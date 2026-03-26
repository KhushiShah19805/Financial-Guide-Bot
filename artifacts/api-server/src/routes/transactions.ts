import { Router, type IRouter } from "express";
import { db, transactionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/transactions", async (req, res) => {
  try {
    const { user, month, year } = req.query as Record<string, string>;

    const transactions = await db
      .select()
      .from(transactionsTable)
      .orderBy(desc(transactionsTable.createdAt));

    let filtered = transactions;

    if (user) {
      filtered = filtered.filter((t) => t.user === user);
    }
    if (month && year) {
      filtered = filtered.filter((t) => {
        const d = new Date(t.date);
        return (
          d.getMonth() + 1 === parseInt(month) &&
          d.getFullYear() === parseInt(year)
        );
      });
    }

    res.json(filtered);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/transactions", async (req, res) => {
  try {
    const { amount, category, user, type, paymentMode, note, date, receiptUrl } = req.body;

    if (!amount || !category || !user || !type || !date) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const [transaction] = await db
      .insert(transactionsTable)
      .values({
        amount: parseFloat(amount),
        category,
        user,
        type,
        paymentMode: paymentMode || null,
        note: note || null,
        date,
        receiptUrl: receiptUrl || null,
      })
      .returning();

    return res.status(201).json(transaction);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/transactions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { amount, category, user, type, paymentMode, note, date, receiptUrl } = req.body;

    const updateData: Record<string, any> = {};
    if (amount !== undefined) updateData.amount = parseFloat(amount);
    if (category !== undefined) updateData.category = category;
    if (user !== undefined) updateData.user = user;
    if (type !== undefined) updateData.type = type;
    if (paymentMode !== undefined) updateData.paymentMode = paymentMode;
    if (note !== undefined) updateData.note = note;
    if (date !== undefined) updateData.date = date;
    if (receiptUrl !== undefined) updateData.receiptUrl = receiptUrl;

    const [transaction] = await db
      .update(transactionsTable)
      .set(updateData)
      .where(eq(transactionsTable.id, id))
      .returning();

    res.json(transaction);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/transactions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(transactionsTable).where(eq(transactionsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
