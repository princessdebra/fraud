from database import FraudDetectionDB

if __name__ == "__main__":
    db = FraudDetectionDB()
    ok = db.create_user(
        email="admin@minet.com",
        name="Admin",
        password="ChangeMe!123",
        role="admin"
    )
    print("Created admin?" , ok)
