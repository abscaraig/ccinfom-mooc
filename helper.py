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

def stringify_dates(rows, date_fields):
    for row in rows:
        for field in date_fields:
            if row.get(field) is not None:
                row[field] = str(row[field])

def validate_year(raw_year):
    if not raw_year: return None, "Parameter 'year' is required."

    try:
        year = int(raw_year)
        if year < 1900 or year > 2100:
            return None, "Invalid 'year' value."
        else:
            return year, None
    except ValueError:
        return None, "Parameter 'year' must be an integer."


def validate_month(raw_month):
    if not raw_month: return None, "Parameter 'month' is required."

    try:
        month = int(raw_month)
        if month < 1 or month > 12:
            return None, "Parameter 'month' must be between 1 and 12."
        else:
            return month, None
    except ValueError:
        return None, "Parameter 'month' must be an integer."
    