"""Thin wrapper over the team's browser driver."""


def launch_browser(headless=True):
    """Start a Chrome instance. Takes about 4 s on the CI runners.

    The returned object has new_page() and quit().
    """
    from testkit._driver import Chrome

    return Chrome(headless=headless)
