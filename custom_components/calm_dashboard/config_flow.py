"""Adding the integration: nothing to fill in, everything is set on the dashboard itself."""

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from . import async_page_exists
from .const import DOMAIN


class CalmDashboardConfigFlow(ConfigFlow, domain=DOMAIN):
    """Asks for a confirmation only."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Handle adding it by hand."""
        if async_page_exists(self.hass):
            return self.async_abort(reason="page_exists")
        if user_input is None:
            return self.async_show_form(step_id="user")
        return self.async_create_entry(title="Calm Dashboard", data={})
