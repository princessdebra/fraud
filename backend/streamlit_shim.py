"""
Neutralize Streamlit when reusing UI-era modules (score_runtime) from FastAPI.

score_runtime.py does `import streamlit as st` and appends debug output to
`st.session_state.debug_messages`. Outside a Streamlit runtime that raises.
We register a minimal fake `streamlit` module in sys.modules BEFORE those
modules are imported, so the ML code runs untouched in an API process.

Import this module first, before importing score_runtime.
"""
from __future__ import annotations
import sys
import types


class _SessionState(dict):
    """dict that also supports attribute access, like st.session_state."""
    def __getattr__(self, k):
        try:
            return self[k]
        except KeyError as e:
            raise AttributeError(k) from e

    def __setattr__(self, k, v):
        self[k] = v


def install() -> None:
    if "streamlit" in sys.modules and getattr(sys.modules["streamlit"], "_is_shim", False):
        return
    st = types.ModuleType("streamlit")
    st._is_shim = True
    st.session_state = _SessionState(debug_messages=[])

    # No-op stubs for the handful of st.* calls that may run at import/score time.
    def _noop(*_a, **_k):
        return None

    for name in ("write", "info", "warning", "error", "success", "code",
                 "markdown", "cache_data", "cache_resource", "spinner"):
        setattr(st, name, _noop)

    # cache decorators must return the wrapped fn
    def _passthrough_decorator(*_a, **_k):
        def wrap(fn=None):
            return fn if fn is not None else (lambda f: f)
        # support both @st.cache_data and @st.cache_data(...)
        if _a and callable(_a[0]):
            return _a[0]
        return wrap
    st.cache_data = _passthrough_decorator
    st.cache_resource = _passthrough_decorator

    sidebar = types.SimpleNamespace(
        error=_noop, info=_noop, success=_noop, warning=_noop,
        write=_noop, code=_noop, markdown=_noop,
    )
    st.sidebar = sidebar

    sys.modules["streamlit"] = st
