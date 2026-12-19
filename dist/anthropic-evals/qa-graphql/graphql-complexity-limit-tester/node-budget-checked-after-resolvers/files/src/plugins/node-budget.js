// Added after INC-212. Caps how much one operation can pull.
function countNodes(value) {
  if (Array.isArray(value)) return value.reduce((n, v) => n + countNodes(v), 0);
  if (value && typeof value === 'object') {
    return 1 + Object.values(value).reduce((n, v) => n + countNodes(v), 0);
  }
  return 0;
}

export function nodeBudget({ maxNodes }) {
  return {
    async requestDidStart() {
      return {
        async willSendResponse({ response }) {
          if (response.body.kind !== 'single') return;
          const nodes = countNodes(response.body.singleResult.data);
          if (nodes > maxNodes) {
            response.body.singleResult = {
              errors: [
                {
                  message: `Operation exceeded the node budget of ${maxNodes} (counted ${nodes})`,
                  extensions: { code: 'NODE_BUDGET_EXCEEDED' },
                },
              ],
            };
            response.http.status = 400;
          }
        },
      };
    },
  };
}
