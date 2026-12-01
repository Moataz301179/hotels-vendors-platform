import pytest

from hvccp.canonical import CanonicalizationError, canonical_bytes


def test_rfc8785_key_order_utf16():
    # RFC 8785 section 3.2.3 sorting example (property names only)
    obj = {"\u20ac": 1, "\r": 2, "\ufb33": 3, "1": 4, "\U0001F600": 5, "\u0080": 6, "\u00f6": 7}
    keys_in_order = ["\r", "1", "\u0080", "\u00f6", "\u20ac", "\U0001F600", "\ufb33"]
    expected = "{" + ",".join(f'"{k}":{obj[k]}' for k in keys_in_order).replace("\r", "\\r") + "}"
    assert canonical_bytes(obj).decode() == expected


def test_no_whitespace_and_literals():
    assert canonical_bytes({"b": [True, None, "x"], "a": 1}) == b'{"a":1,"b":[true,null,"x"]}'


@pytest.mark.parametrize("bad", [1.5, float("nan"), 2**60])
def test_floats_and_unsafe_ints_rejected(bad):
    with pytest.raises(CanonicalizationError):
        canonical_bytes({"v": bad})
