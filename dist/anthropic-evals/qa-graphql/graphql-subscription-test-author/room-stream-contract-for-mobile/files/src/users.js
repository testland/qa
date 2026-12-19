const USERS = new Map([
  ['u_dana', { id: 'u_dana', name: 'Dana' }],
  ['u_lee', { id: 'u_lee', name: 'Lee' }],
]);

export const users = {
  async byId(id) {
    const user = USERS.get(id);
    if (!user) throw new Error(`unknown user ${id}`);
    return user;
  },
};
