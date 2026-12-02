class TransferDeclined(Exception):
    """The bank rejected the transfer (closed account, compliance hold)."""


class GatewayUnavailable(Exception):
    """Every attempt to reach the gateway timed out."""
