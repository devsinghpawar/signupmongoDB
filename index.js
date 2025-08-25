const bcrypt = require("bcrypt");
const express = require("express");
const { UserModel, TodoModel } = require("./db");
const jwt = require("jsonwebtoken");
const JWT_SECRET = "aslkdfhasksjf";
const mongoose = require("mongoose");
const { z } = require("zod");

mongoose.connect(
  "mongodb+srv://pawarsinghdev2:aIAAqczxfEUvQiOY@cluster0.lekpjii.mongodb.net/todo-dev-22"
);
const app = express();
app.use(express.json());

app.post("/signup", async function (req, res) {
  const requiredBody = z.object({
    email: z.string().min(3).max(100).email(),
    name: z.string().min(3).max(100),
    password: z.string().min(3).max(30),
  });

  const parsedDataWithSuccess = requiredBody.safeParse(req.body);

  if (!parsedDataWithSuccess.success) {
    res.json({
      message: "Incorrect format",
      errors: parsedDataWithSuccess.error,
    });
  }

  const email = req.body.email;
  const password = req.body.password;
  const name = req.body.name;

  let errorThrown = false;
  try {
    const hashedPassword = await bcrypt.hash(password, 5);
    console.log(hashedPassword);

    await UserModel.create({
      email: email,
      password: hashedPassword,
      name: name,
    });
  } catch (error) {
    console.log(error, "error");
    res.json({
      message: "User already exists",
    });
    errorThrown = true;
  }

  if (!errorThrown) {
    res.json({
      message: "You are signed up ",
    });
  }
});

app.post("/signin", async function (req, res) {
  const email = req.body.email;
  const password = req.body.password;

  const response = await UserModel.findOne({
    email: email,
  });
  console.log(response);

  if (!response) {
    res.status(403).json({
      message: "User does not exist in our db",
    });
  }

  const passwordMatch = await bcrypt.compare(password, response.password);

  if (passwordMatch) {
    const token = jwt.sign(
      {
        id: response._id.toString(),
      },
      JWT_SECRET
    );
    res.json({
      token: token,
    });
  } else {
    res.status(403).json({
      message: "Incorrect credentials",
    });
  }
});
app.post("/todo", auth, function (req, res) {
  // console.log(req);
  const userId = req.userId;
  const title = req.body.title;
  const done = req.body.done;

  TodoModel.create({
    userId: userId,
    title: title,
    done: done,
  });
  res.json({
    userId: userId,
    title: title,
    done: done,
  });
});
app.get("/todos", auth, async function (req, res) {
  const userId = req.userId;

  const todos = await TodoModel.find({
    userId,
  });

  res.json({
    todos: todos,
  });
});

function auth(req, res, next) {
  const token = req.headers.token;

  const decodedUser = jwt.verify(token, JWT_SECRET);
  // console.log(decodedUser);

  if (decodedUser) {
    req.userId = decodedUser.id;
    next();
  } else {
    res.status(403).json({
      message: "Incorrect credentials",
    });
  }
}

app.listen(3000);
