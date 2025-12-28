from flask import Blueprint, request, render_template, current_app, jsonify
from MySQLdb.cursors import DictCursor
import traceback

confirm_booking_bp = Blueprint('confirm_booking', __name__, url_prefix='/user')

# ===============================
# عرض صفحة الدفع (Confirm Booking)
# ===============================
@confirm_booking_bp.route('/confirm_booking', methods=['GET'])
def confirm_booking():
    try:
        spot_id = request.args.get("spot_id")
        company = request.args.get("company")
        governorate = request.args.get("governorate")
        user_id = request.args.get("userId")
        extra_services = request.args.get("extra_services", "").split(",")
        total_cost = request.args.get("total_cost")

        return render_template(
            "confirm_booking.html",
            spot_id=spot_id,
            company=company,
            governorate=governorate,
            user_id=user_id,
            extra_services=extra_services,
            total_cost=total_cost,
            booking_time="Now"  # ممكن تعدليها لتعرض وقت الحجز الفعلي
        )
    except Exception as e:
        traceback.print_exc()
        return f"⚠️ Error loading confirm booking page: {str(e)}", 500


# ===============================
# معالجة الدفع
# ===============================
@confirm_booking_bp.route('/pay', methods=['POST'])
def pay():
    cursor = None
    try:
        spot_id = request.form.get("spot_id")
        user_id = request.form.get("user_id")
        company = request.form.get("company")
        governorate = request.form.get("governorate")
        total_cost = request.form.get("total_cost")
        payment_method = request.form.get("payment_method")
        extra_services = request.form.get("extra_services")

        mysql = current_app.config["MYSQL"]
        cursor = mysql.connection.cursor()

        # ✅ حفظ العملية في جدول payments
        cursor.execute("""
            INSERT INTO payments (user_id, spot_id, company, governorate, total_cost, payment_method, extra_services, status)
            VALUES (%s, %s, %s, %s, %s, %s, %s, 'success')
        """, (user_id, spot_id, company, governorate, total_cost, payment_method, extra_services))

        # ✅ حفظ الحجز في جدول reserved_spots
        cursor.execute("""
            INSERT INTO reserved_spots (user_id, spot_id, start_time, status)
            VALUES (%s, %s, NOW(), 'active')
        """, (user_id, spot_id))

        mysql.connection.commit()

        return jsonify({"success": True, "redirect_url": f"/user/end_booking?spot_id={spot_id}&user_id={user_id}"})

    except Exception as e:
        if cursor:
            mysql.connection.rollback()
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)})
    finally:
        if cursor:
            cursor.close()


# ===============================
# معالجة الاسترجاع (Refund)
# ===============================
@confirm_booking_bp.route('/refund', methods=['POST'])
def refund():
    cursor = None
    try:
        user_id = request.form.get("user_id")
        spot_id = request.form.get("spot_id")

        mysql = current_app.config["MYSQL"]
        cursor = mysql.connection.cursor()

        # ✅ حذف العملية من جدول payments
        cursor.execute("DELETE FROM payments WHERE user_id=%s AND spot_id=%s", (user_id, spot_id))

        # ✅ تحرير الموقف من جدول reserved_spots
        cursor.execute("DELETE FROM reserved_spots WHERE user_id=%s AND spot_id=%s", (user_id, spot_id))

        mysql.connection.commit()

        # ✅ إرسال إيميل للمستخدم
        send_refund_email(user_id, spot_id)

        return jsonify({"success": True, "message": "Refund processed"})
    except Exception as e:
        if cursor:
            mysql.connection.rollback()
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)})
    finally:
        if cursor:
            cursor.close()


# ===============================
# دالة إرسال الإيميل (مثال)
# ===============================
def send_refund_email(user_id, spot_id):
    cursor = current_app.config["MYSQL"].connection.cursor(DictCursor)
    cursor.execute("SELECT email FROM users WHERE id=%s", (user_id,))
    user = cursor.fetchone()
    cursor.close()

    if user and user["email"]:
        recipient = user["email"]
        subject = "Refund Processed - autoSpot"
        body = f"""
        Dear User,

        Your payment for spot {spot_id} has been refunded.
        Please note: Extra service fees are non-refundable.

        Regards,
        autoSpot Team
        """

        import smtplib
        from email.mime.text import MIMEText

        msg = MIMEText(body)
        msg["Subject"] = subject
        msg["From"] = "noreply@autospot.com"
        msg["To"] = recipient

        with smtplib.SMTP("localhost") as server:
            server.sendmail(msg["From"], [recipient], msg.as_string())