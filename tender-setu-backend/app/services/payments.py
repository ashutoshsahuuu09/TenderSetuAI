from app.schemas.subscription import CheckoutOut


def create_checkout(plan: str) -> CheckoutOut:
    return CheckoutOut(checkout_url=f"local://checkout/{plan}", status="pending")
