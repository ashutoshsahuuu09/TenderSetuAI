def assess_eligibility(company, tender) -> tuple[bool, float, list[str]]:
    reasons = []
    if not company:
        return False, 0.0, ["Create a company profile to check eligibility."]
    if company.industry and tender.category and company.industry.lower() == tender.category.lower():
        reasons.append("Company industry matches the tender category.")
    if company.annual_turnover is not None and tender.estimated_value is not None:
        if company.annual_turnover >= tender.estimated_value:
            reasons.append("Company turnover meets or exceeds the estimated tender value.")
        else:
            reasons.append("Company turnover is below the estimated tender value.")
    score = min(100.0, len(reasons) * 50.0)
    eligible = bool(reasons) and score >= 50
    return eligible, score, reasons or ["Insufficient company profile data to determine eligibility."]
