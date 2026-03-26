import { Router, type IRouter } from "express";
import { db, investmentsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/investments", async (req, res) => {
  try {
    const investments = await db
      .select()
      .from(investmentsTable)
      .orderBy(desc(investmentsTable.createdAt));
    res.json(investments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/investments", async (req, res) => {
  try {
    const { name, type, investedAmount, currentValue, user, note } = req.body;

    if (!name || !type || investedAmount === undefined || currentValue === undefined || !user) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const [investment] = await db
      .insert(investmentsTable)
      .values({
        name,
        type,
        investedAmount: parseFloat(investedAmount),
        currentValue: parseFloat(currentValue),
        user,
        note: note || null,
      })
      .returning();

    return res.status(201).json(investment);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/investments/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, type, investedAmount, currentValue, note } = req.body;

    const [investment] = await db
      .update(investmentsTable)
      .set({
        ...(name && { name }),
        ...(type && { type }),
        ...(investedAmount !== undefined && { investedAmount: parseFloat(investedAmount) }),
        ...(currentValue !== undefined && { currentValue: parseFloat(currentValue) }),
        ...(note !== undefined && { note }),
        updatedAt: new Date(),
      })
      .where(eq(investmentsTable.id, id))
      .returning();

    res.json(investment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/investments/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(investmentsTable).where(eq(investmentsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
