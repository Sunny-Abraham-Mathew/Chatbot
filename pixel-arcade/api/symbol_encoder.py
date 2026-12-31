import string

SYMBOLS = string.punctuation

ENCODE_MAP = {
    symbol: f"~{ord(symbol):02X}~"
    for symbol in SYMBOLS
}

DECODE_MAP = {
    encoded: symbol
    for symbol, encoded in ENCODE_MAP.items()
}


def encode(text: str) -> str:
    """Convert ASCII keyboard punctuation into encoded representations."""
    return "".join(ENCODE_MAP.get(char, char) for char in text)


def decode(text: str) -> str:
    """Convert encoded punctuation representations back into their originals."""
    result = []
    i = 0

    while i < len(text):
        matched = False

        for encoded, original in DECODE_MAP.items():
            if text.startswith(encoded, i):
                result.append(original)
                i += len(encoded)
                matched = True
                break

        if not matched:
            result.append(text[i])
            i += 1

    return "".join(result)
