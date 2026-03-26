import { Router, type IRouter } from "express";
import { db, transactionsTable, investmentsTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

const INITIAL_SAVINGS = {
  khushi: 38000,
  mukund: 5000,
};

const getWealthLevel = (netWorth: number) => {
  if (netWorth < 50000) return { level: 1, name: "Beginner" };
  if (netWorth < 100000) return { level: 2, name: "Starter" };
  if (netWorth < 300000) return { level: 3, name: "Saver" };
  if (netWorth < 1000000) return { level: 4, name: "Investor" };
  return { level: 5, name: "Wealth Builder" };
};

router.get("/summary", async (req, res) => {
  try {
    const [transactions, investments] = await Promise.all([
      db.select().from(transactionsTable).orderBy(desc(transactionsTable.createdAt)),
      db.select().from(investmentsTable).orderBy(desc(investmentsTable.createdAt)),
    ]);

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const monthlyTransactions = transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear;
    });

    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalSavings = transactions
      .filter((t) => t.type === "saving")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalInvestments = investments.reduce((sum, i) => sum + i.currentValue, 0);

    const monthlyIncome = monthlyTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlyExpenses = monthlyTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const khushiExpenses = transactions
      .filter((t) => t.user === "Khushi" && t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const mukundExpenses = transactions
      .filter((t) => t.user === "Mukund" && t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const khushiSavings = INITIAL_SAVINGS.khushi + totalSavings - khushiExpenses;
    const mukundSavings = INITIAL_SAVINGS.mukund - mukundExpenses;

    const netWorth =
      INITIAL_SAVINGS.khushi +
      INITIAL_SAVINGS.mukund +
      totalIncome -
      totalExpenses +
      totalInvestments;

    const wealthLevel = getWealthLevel(netWorth);

    res.json({
      totalIncome,
      totalExpenses,
      totalSavings,
      totalInvestments,
      netWorth,
      monthlyExpenses,
      monthlyIncome,
      khushiSavings: Math.max(0, khushiSavings),
      mukundSavings: Math.max(0, mukundSavings),
      wealthLevel: wealthLevel.level,
      wealthLevelName: wealthLevel.name,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
