def clean_text(value, title_case=False):

    # if value is not a string
    if not isinstance(value, str):
        return None

    # if string, normalize
    cleaned = " ".join(value.split()).strip()

    # if string is empty, return nothing
    if not cleaned:
        return None
    else:
        return cleaned.title() if title_case else cleaned

    