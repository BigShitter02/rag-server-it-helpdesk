
import os
import logging
from uuid import uuid4
from datetime import datetime, timezone

from dotenv import load_dotenv
from telegram import Update
from telegram.ext import (
    Application,
    CommandHandler,
    MessageHandler,
    ContextTypes,
    filters
)

from backend.rag import generate_answer
from backend.database import SessionLocal
from backend import models


# ==========================================
# 1. KONFIGURASI
# ==========================================

load_dotenv()

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")

if not TOKEN:
    raise ValueError(
        "TELEGRAM_BOT_TOKEN tidak ditemukan di file .env"
    )

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO
)

logger = logging.getLogger(__name__)


# ==========================================
# 2. PERINTAH /START
# ==========================================

async def start(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    await update.message.reply_text(
        "Halo! Selamat datang di AI IT Helpdesk.\n\n"
        "Saya dapat membantu menangani masalah IT.\n\n"
        "FITUR YANG TERSEDIA:\n"
        "- Tanya jawab AI IT Helpdesk\n"
        "- Membuat tiket laporan IT\n"
        "- Memeriksa status tiket\n\n"
        "DAFTAR PERINTAH:\n"
        "/start - Menu bantuan\n"
        "/ticket - Membuat tiket IT\n"
        "/status ID_TIKET - Memeriksa status tiket\n"
        "/cancel - Membatalkan pembuatan tiket\n\n"
        "Silakan kirim pertanyaan atau gunakan /ticket."
    )


# ==========================================
# 3. FITUR RAG - TANYA JAWAB AI
# ==========================================

async def handle_message(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    question = update.message.text

    await update.message.reply_text(
        "Sedang menganalisis masalah kamu. Mohon tunggu..."
    )

    try:
        answer = generate_answer(question)

        await update.message.reply_text(answer)

    except Exception:
        logger.exception(
            "Terjadi kesalahan saat memproses pertanyaan."
        )

        await update.message.reply_text(
            "Maaf, terjadi kesalahan saat memproses pertanyaan. "
            "Silakan coba kembali."
        )


# ==========================================
# 4. MEMULAI PEMBUATAN TIKET
# ==========================================

async def ticket_command(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    context.user_data["ticket_data"] = {}
    context.user_data["ticket_step"] = "requester"

    await update.message.reply_text(
        "=== PEMBUATAN TIKET IT ===\n\n"
        "Silakan masukkan nama pelapor:"
    )


# ==========================================
# 5. MEMPROSES INPUT TIKET
# ==========================================

async def handle_ticket_input(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    step = context.user_data.get("ticket_step")
    answer = update.message.text.strip()

    if not step:
        return

    ticket_data = context.user_data["ticket_data"]

    # --------------------------------------
    # NAMA PELAPOR
    # --------------------------------------

    if step == "requester":

        if len(answer) < 2:
            await update.message.reply_text(
                "Nama minimal 2 karakter. Silakan coba lagi:"
            )
            return

        ticket_data["requester"] = answer

        context.user_data["ticket_step"] = "category"

        await update.message.reply_text(
            "Masukkan kategori masalah:\n\n"
            "Contoh:\n"
            "- Printer\n"
            "- Komputer\n"
            "- Jaringan\n"
            "- Software"
        )

    # --------------------------------------
    # KATEGORI MASALAH
    # --------------------------------------

    elif step == "category":

        if not answer:
            await update.message.reply_text(
                "Kategori tidak boleh kosong. Silakan coba lagi:"
            )
            return

        ticket_data["category"] = answer

        context.user_data["ticket_step"] = "description"

        await update.message.reply_text(
            "Jelaskan masalah IT yang kamu alami:"
        )

    # --------------------------------------
    # DESKRIPSI MASALAH
    # --------------------------------------

    elif step == "description":

        if len(answer) < 5:
            await update.message.reply_text(
                "Deskripsi minimal 5 karakter. Silakan jelaskan kembali:"
            )
            return

        ticket_data["description"] = answer

        context.user_data["ticket_step"] = "location"

        await update.message.reply_text(
            "Masukkan lokasi kamu atau perangkat.\n\n"
            "Contoh: Ruang Administrasi\n"
            "Jika tidak ada, ketik tanda strip (-)."
        )

    # --------------------------------------
    # LOKASI DAN SIMPAN KE DATABASE
    # --------------------------------------

    elif step == "location":

        ticket_data["location"] = (
            None if answer == "-" else answer
        )

        db = SessionLocal()

        try:

            new_ticket = models.Ticket(
                id=str(uuid4()),
                requester=ticket_data["requester"],
                category=ticket_data["category"],
                description=ticket_data["description"],
                location=ticket_data["location"],
                status="open",
                created_at=datetime.now(timezone.utc)
            )

            db.add(new_ticket)
            db.commit()
            db.refresh(new_ticket)

            await update.message.reply_text(
                "TIKET BERHASIL DIBUAT!\n\n"
                f"ID Tiket: {new_ticket.id}\n"
                f"Pelapor: {new_ticket.requester}\n"
                f"Kategori: {new_ticket.category}\n"
                f"Deskripsi: {new_ticket.description}\n"
                f"Lokasi: {new_ticket.location or '-'}\n"
                f"Status: {new_ticket.status}\n\n"
                "Laporan kamu berhasil disimpan ke sistem IT Helpdesk."
            )

        except Exception:

            db.rollback()

            logger.exception(
                "Gagal menyimpan tiket ke database."
            )

            await update.message.reply_text(
                "Maaf, tiket gagal disimpan. "
                "Silakan coba kembali."
            )

        finally:

            db.close()

            context.user_data.pop("ticket_data", None)
            context.user_data.pop("ticket_step", None)


# ==========================================
# 6. MEMBATALKAN PEMBUATAN TIKET
# ==========================================

async def cancel_ticket(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    context.user_data.pop("ticket_data", None)
    context.user_data.pop("ticket_step", None)

    await update.message.reply_text(
        "Pembuatan tiket berhasil dibatalkan."
    )


# ==========================================
# 7. FITUR CEK STATUS TIKET
# ==========================================

async def check_ticket_status(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    if not context.args:

        await update.message.reply_text(
            "ID tiket belum dimasukkan.\n\n"
            "Gunakan format:\n"
            "/status ID_TIKET"
        )

        return

    ticket_id = context.args[0]

    db = SessionLocal()

    try:

        ticket = db.query(models.Ticket).filter(
            models.Ticket.id == ticket_id
        ).first()

        if ticket is None:

            await update.message.reply_text(
                "Tiket tidak ditemukan. "
                "Periksa kembali ID tiket kamu."
            )

            return

        await update.message.reply_text(
            "=== DETAIL TIKET IT ===\n\n"
            f"ID Tiket: {ticket.id}\n"
            f"Pelapor: {ticket.requester}\n"
            f"Kategori: {ticket.category}\n"
            f"Deskripsi: {ticket.description}\n"
            f"Lokasi: {ticket.location or '-'}\n"
            f"Status: {ticket.status.upper()}"
        )

    except Exception:

        logger.exception(
            "Gagal memeriksa status tiket."
        )

        await update.message.reply_text(
            "Terjadi kesalahan saat memeriksa tiket."
        )

    finally:

        db.close()


# ==========================================
# 8. ROUTER PESAN TELEGRAM
# ==========================================

async def route_text_message(
    update: Update,
    context: ContextTypes.DEFAULT_TYPE
):
    # Jika pengguna sedang mengisi formulir tiket
    if context.user_data.get("ticket_step"):

        await handle_ticket_input(update, context)

    # Jika tidak sedang membuat tiket, gunakan AI RAG
    else:

        await handle_message(update, context)


# ==========================================
# 9. MENJALANKAN TELEGRAM BOT
# ==========================================

def main():

    application = Application.builder().token(TOKEN).build()

    # Handler perintah
    application.add_handler(
        CommandHandler("start", start)
    )

    application.add_handler(
        CommandHandler("ticket", ticket_command)
    )

    application.add_handler(
        CommandHandler("cancel", cancel_ticket)
    )

    application.add_handler(
        CommandHandler("status", check_ticket_status)
    )

    # Satu handler untuk mengarahkan pesan teks
    application.add_handler(
        MessageHandler(
            filters.TEXT & ~filters.COMMAND,
            route_text_message
        )
    )

    print("AI IT Helpdesk Telegram Bot sedang berjalan...")

    application.run_polling()


if __name__ == "__main__":
    main()
