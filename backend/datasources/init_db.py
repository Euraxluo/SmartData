import sqlite_utils
import datetime
import random
import os

def init_demo_db():
    # Use path relative to this file
    base_dir = os.path.dirname(os.path.abspath(__file__))
    db_path = os.path.join(base_dir, "external_data.db")

    # Clean start if needed, but let's just use replace=True for idempotency if we want
    # For now, let's just make sure we don't crash on existing
    db = sqlite_utils.Database(db_path)

    # 1. T_WAYBILL_DETAIL_H (Waybill History)
    if "T_WAYBILL_DETAIL_H" not in db.table_names():
        waybills = []
        for i in range(100):
            waybills.append({
                "waybill_no": f"WB{10000+i}",
                "order_date": (datetime.date.today() - datetime.timedelta(days=random.randint(0, 30))).isoformat(),
                "origin_site": random.choice(["Hangzhou", "Shanghai", "Beijing"]),
                "dest_site": random.choice(["Guangzhou", "Shenzhen", "Chengdu"]),
                "weight_kg": random.uniform(10.0, 500.0),
                "status": random.choice(["Delivered", "In Transit", "Delayed", "Exception"]),
                "delay_hours": random.choice([0, 0, 0, 2, 5, 12, 24]) if random.random() < 0.2 else 0
            })
        db["T_WAYBILL_DETAIL_H"].insert_all(waybills, pk="waybill_no")

    # 2. T_TMS_DISPATCH_ORDER (Dispatch Info)
    if "T_TMS_DISPATCH_ORDER" not in db.table_names():
        orders = []
        for i in range(50):
            orders.append({
                "dispatch_id": f"DSP{5000+i}",
                "vehicle_id": f"V{random.randint(1000, 9999)}",
                "route_name": random.choice(["Line A", "Line B", "Line C"]),
                "loading_rate": random.uniform(0.5, 1.0),
                "departure_time": datetime.datetime.now().isoformat()
            })
        db["T_TMS_DISPATCH_ORDER"].insert_all(orders, pk="dispatch_id")

    # 3. T_VEHICLE_GPS (Vehicle GPS Data)
    if "T_VEHICLE_GPS" not in db.table_names():
        gps_data = []
        # Ensure unique IDs
        for i in range(30):
            gps_data.append({
                "vehicle_id": f"V{1000+i}", # Sequential to avoid collision
                "latitude": 30.0 + random.uniform(0, 5),
                "longitude": 120.0 + random.uniform(0, 5),
                "speed_kmh": random.uniform(0, 100),
                "last_update": datetime.datetime.now().isoformat()
            })
        db["T_VEHICLE_GPS"].insert_all(gps_data, pk="vehicle_id")

    print(f"Demo DB Initialized at {db_path}")

if __name__ == "__main__":
    init_demo_db()
