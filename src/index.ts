import express from "express";

const app = express();
const PORT = 8080;

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ status: "ok", message: "URL Shortener" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
