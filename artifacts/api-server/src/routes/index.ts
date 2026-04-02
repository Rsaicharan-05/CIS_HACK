import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import facilitiesRouter from "./facilities.js";
import bookingsRouter from "./bookings.js";
import tournamentsRouter from "./tournaments.js";
import fixturesRouter from "./fixtures.js";
import teamsRouter from "./teams.js";
import usersRouter from "./users.js";
import wcdRouter from "./wcd.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/facilities", facilitiesRouter);
router.use("/bookings", bookingsRouter);
router.use("/tournaments", tournamentsRouter);
router.use("/fixtures", fixturesRouter);
router.use("/teams", teamsRouter);
router.use("/users", usersRouter);
router.use("/wcd", wcdRouter);

export default router;
