// All
// CSC 351
// 12-04-2024
// Routes for all pages

//******************************************************************************
//*** set up an HTTP server off port 3000
//******************************************************************************
const express = require("express");
const app = express();
const port = 3000;

//******************************************************************************
//*** set up mysql connections - MODIFIED TO USE mysql2 AND A POOL
// ******************************************************************************
var mysql = require("mysql2");

// Requires the exported pool object from the local 'mysql.js' file
const pool = require("./mysql");

//*** server waits indefinitely for incoming requests
app.listen(port, function () {
  console.log("NodeJS app listening on port " + port);
});

//*** setup middleware to process body and sessions
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const session = require("express-session");
app.use(
  session({
    secret: "replace-this-with-a-random-secret",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }, // secure:true only if using HTTPS
  })
);
app.use(express.json());

app.use(express.static("public"));

function requireLogin(req, res, next) {
  if (!req.session.user || !req.session.user.username) {
    return res.redirect("/login");
  }
  next();
}

//*** create form parser
const bodyParser = require("body-parser");
app.use(bodyParser.urlencoded({ extended: true }));

//******************************************************************************
//*** File system module used for accessing files in nodejs (using promises API)
//******************************************************************************
const fsp = require("fs").promises; // Using fs/promises for async/await

// Modified to be async and use await fsp.readFile
async function readAndServe(path, res) {
  try {
    const data = await fsp.readFile(path);
    res.setHeader("Content-Type", "text/html");
    res.end(data);
  } catch (err) {
    console.error("File Read Error:", err);
    res
      .status(404)
      .send(
        "<html><body><h1>404 Not Found</h1><p>The file " +
          path +
          " could not be served.</p></body></html>"
      );
  }
}

/////
// GETS
/////
app.get("/", async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/home.html", res);
});

app.get("/header", async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/header.html", res);
});

app.get("/api/session", (req, res) => {
  // Return wherether user is logged in
  res.json({ loggedIn: !!req.session.user });
});

app.get("/home", async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/home.html", res);
});

app.get("/login", async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/login.html", res);
});

app.get("/register", async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/register.html", res);
});

app.get("/menu", requireLogin, async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/menu.html", res);
});

app.get("/cart", requireLogin, async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/cart.html", res);
});

app.get("/logout", (req, res) => {
  // Destroy session and redirect to home
  req.session.destroy(() => {
    res.redirect("/home");
  });
});

app.get("/reservation", requireLogin, async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/reservation.html", res);
});

app.get("/api/menu", requireLogin, async (req, res) => {
  // Fetch menu items from the database
  const [rows] = await pool.execute("SELECT * FROM foods");
  res.json(rows);
});

app.get("/checkout", async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/checkout.html", res);
});

app.get("/api/cart", requireLogin, async (req, res) => {
  // Map to cart items
  req.session.cart = Array.from(
    new Map(req.session.cart.map((item) => [item.name, item])).values()
  );
  res.json(req.session.cart || []);
});

app.get("/reservation_change", requireLogin, async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/reservation_change.html", res);
});

app.get("/review_order", requireLogin, async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/review_order.html", res);
});

app.get("/edit_order", async (req, res) => {
  // Await the file serving operation
  await readAndServe("src/edit_order.html", res);
});

app.get("/api/review_order", requireLogin, async (req, res) => {
  try {
    // Fetch orders for the logged-in user from database
    console.log("Fetching orders for user:", req.session.user.username);
    const [rows] = await pool.execute(
      `SELECT oid
      FROM place
      WHERE username = ?`,
      [req.session.user.username]
    );
    console.log(rows);

    if (rows.length === 0) {
      return res.json({ error: "No orders found." });
    }

    res.json(rows);
  } catch (err) {
    //  Handle errors
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/order_details/:oid", requireLogin, async (req, res) => {
  // get saved oid
  const { oid } = req.params;
  console.log(oid);

  try {
    // Query order details using oid
    const [rows] = await pool.query(
      "SELECT orders.pickup_time, foods.name, foods.price, num FROM orders INNER JOIN contain using(oid) INNER JOIN foods using (fid) WHERE oid = ?",
      [oid]
    );

    // Construct response object which has oid, pickup_time, and map of food information
    res.json({
      oid,
      pickup_time:
        rows.length > 0
          ? rows[0].pickup_time.toLocaleString("en-US", {
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          : null,
      contents: rows.map((r) => ({
        name: r.name,
        price: r.price,
        quantity: r.num,
      })),
    });
  } catch (err) {
    //  Handle errors
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

app.get("/api/reservation_change", requireLogin, async (req, res) => {
  try {
    // Fetch reservations for the logged-in user from database
    const [rows] = await pool.execute(
      `SELECT rid, DATE_FORMAT(DateTime, '%Y-%m-%d %H:%i:%s') AS DateTime, guests_number
      FROM reserve JOIN reservations using(rid)
      WHERE username = ?`,
      [req.session.user.username]
    );
    console.log(rows);

    //  Handle no reservations case
    if (rows.length === 0) {
      return res.json({ error: "No reservations found." });
    }

    res.json(rows);
  } catch (err) {
    //  Handle errors
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.post("/api/delete_order", async (req, res) => {
  // get saved oid
  const { oid } = req.body;

  // Ensure oid is provided
  if (!oid) {
    return res
      .status(400)
      .json({ success: false, message: "Order ID required." });
  }

  try {
    // Delete payment rows linked to this order in database
    const [resultPayment] = await pool.execute(
      `DELETE p
       FROM payment AS p
       INNER JOIN pay AS y ON p.pid = y.pid
       WHERE y.oid = ?`,
      [oid]
    );

    // Delete from pay table in database
    const [resultPay] = await pool.execute("DELETE FROM pay WHERE oid = ?", [
      oid,
    ]);

    // Delete the order from orders table in database
    const [resultOrder] = await pool.execute(
      "DELETE FROM orders WHERE oid = ?",
      [oid]
    );

    // Send success response if order was deleted
    if (resultOrder.affectedRows > 0) {
      res.json({ success: true, message: `Order ${oid} deleted.` });
    } else {
      res.status(404).json({ success: false, message: "Order not found." });
    }
  } catch (err) {
    //  Handle errors
    console.error(err);
    res.status(500).json({ success: false, message: "Server error." });
  }
});

app.get("/api/edit_order", async (req, res) => {
  // get saved oid from session
  const oid = req.session.currentOrderId;

  // Ensure oid is provided
  if (!oid) {
    return res
      .status(400)
      .json({ success: false, message: "Order ID required." });
  }

  try {
    // Query food items in the order from datbase
    const [containRows] = await pool.query(
      "SELECT fid, num FROM contain WHERE oid = ?",
      [oid]
    );

    // Query pickup time from orders table in database
    const [pickupRows] = await pool.query(
      "SELECT pickup_time FROM orders WHERE oid = ?",
      [oid]
    );

    // Build dictionary of foods
    const [fTable] = await pool.query("SELECT name, fid, price FROM foods");
    const dictionary = {};
    fTable.forEach(({ name, fid, price }) => {
      dictionary[name] = { fid, price };
    });

    // Construct response object which has oid, pickup_time, and food dictionary
    res.json({
      success: true,
      oid,
      pickup_time: pickupRows[0]?.pickup_time,
      contents: containRows,
      foods: dictionary,
    });
  } catch (err) {
    //  Handle errors
    console.error("SQL Error:", err);
    res.status(500).json({
      success: false,
      message: "Database error. Please try again later.",
    });
  }
});

app.post("/api/set_current_order", (req, res) => {
  // get oid from body
  const { oid } = req.body;

  // Store oid in session
  req.session.currentOrderId = oid;

  res.json({ message: "Order ID saved to session" });
});

app.post("/api/edit_order", async (req, res) => {
  try {
    // get saved oid from session
    const oid = req.session.currentOrderId;

    // Ensure oid is provided
    if (!oid) {
      return res
        .status(401)
        .json({ success: false, message: "No order in session" });
    }

    const { pickup_time, contents, card_type, card_number, cvv } = req.body;
    const sec_code = cvv; // map cvv to DB column in payment table

    // Calculate order_cost
    let order_cost = 0;
    contents.forEach((item) => {
      order_cost += item.price * item.quantity;
      order_cost = Math.round(order_cost * 100) / 100; // round to 2 decimals
    });

    // Calculate paid_amount with 6% tax
    let paid_amount = order_cost * 1.06;
    paid_amount = Math.round(paid_amount * 100) / 100; // round to 2 decimals

    //format date to MySQL datetime format
    function formatDateToMySQL(date) {
      const pad = (n) => (n < 10 ? "0" + n : n);
      return (
        date.getFullYear() +
        "-" +
        pad(date.getMonth() + 1) +
        "-" +
        pad(date.getDate()) +
        " " +
        pad(date.getHours()) +
        ":" +
        pad(date.getMinutes()) +
        ":" +
        pad(date.getSeconds())
      );
    }
    const order_date = formatDateToMySQL(new Date());

    // Update orders table with edited order information
    await pool.execute(
      `UPDATE orders
       SET order_cost = ?, pickup_time = ?, order_date = ?
       WHERE oid = ?`,
      [order_cost, pickup_time, order_date, oid]
    );

    // Get existing items for in the original order
    const [containRows] = await pool.query(
      "SELECT fid, num FROM contain WHERE oid = ?",
      [oid]
    );

    // Build a map of existing fid → num (as strings)
    const existingMap = {};
    containRows.forEach((row) => {
      existingMap[String(row.fid)] = row.num;
    });

    // Normalize frontend contents to strings
    const newItems = contents.map((item) => ({
      fid: String(item.fid), // force string to match DB
      quantity: Number(item.quantity), // keep numeric if num column is numeric
    }));
    const newFids = new Set(newItems.map((i) => i.fid));

    // Determine whether to update quantity of food item or insert new food item and its quantity
    for (const { fid, quantity } of newItems) {
      if (existingMap.hasOwnProperty(fid)) {
        // Row exists: update quantity
        await pool.execute(
          "UPDATE contain SET num = ? WHERE oid = ? AND fid = ?",
          [quantity, oid, fid]
        );
      } else {
        // Row does not exist: insert new
        await pool.execute(
          "INSERT INTO contain (oid, fid, num) VALUES (?, ?, ?)",
          [oid, fid, quantity]
        );
      }
    }

    // Delete original items missing from new order in contain table
    if (newItems.length > 0) {
      for (const fid of Object.keys(existingMap)) {
        if (!newFids.has(fid)) {
          await pool.execute("DELETE FROM contain WHERE oid = ? AND fid = ?", [
            oid,
            fid,
          ]);
        }
      }
    } else {
      // If contents is empty, skip delete unless you want to clear the order
      console.warn(
        "No items in contents; skipping delete to avoid accidental full wipe"
      );
    }
    // Select payment ID from payment table in database
    const [payRows] = await pool.query("SELECT pid FROM pay WHERE oid = ?", [
      oid,
    ]);
    if (payRows.length === 0) {
      return res
        .status(404)
        .json({
          success: false,
          message: "No payment record found for this order",
        });
    }
    const pid = payRows[0].pid;

    // Update payment table with edited payment information using pid
    await pool.execute(
      `UPDATE payment
       SET paid_amount = ?, card_type = ?, card_number = ?, sec_code = ?
       WHERE pid = ?`,
      [paid_amount, card_type, card_number, sec_code, pid]
    );

    res.json({ success: true, message: "Order updated successfully" });
  } catch (err) {
    //  Handle errors
    console.error("Error updating order:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error updating order" });
  }
});

app.post("/api/reservation_delete", requireLogin, async (req, res) => {
  console.log("body:", req.body);

  // get rid from body
  const rid = req.body.rid;
  try {
    // Delete reservation from database using rid
    await pool.execute("DELETE FROM reservations WHERE rid = ?", [rid]);
    res.send("success");
  } catch (err) {
    //  Handle errors
    console.error("SQL Error:", err);
    res.send("Database error. Please try again later.");
  }
});

app.post("/login", async (req, res) => {
  // get username and password from body
  const username = req.body.username;
  const password = req.body.password;

  try {
    // Query database for matching username and password
    const [rows] = await pool.execute(
      `SELECT username, password
      from customers
      WHERE username = ? AND password = ?`,
      [username, password]
    );

    // If match found, set session user and send success response
    if (rows.length > 0) {
      req.session.user = {
        username: rows[0].username,
      };
      res.send("success");
    } else {
      res.send("Invalid username or password");
    }
  } catch (err) {
    //  Handle errors
    console.error("SQL Error:", err);
    // send message to appear in login page without replacing it
    res.send("Database error. Please try again later.");
  }
});

app.post("/api/reservation_update", requireLogin, async (req, res) => {
  // get rid, date, time, guests_number from body
  const rid = req.body.rid;
  const date = req.body.date;
  let time = req.body.time;
  time = time + ":00"; // add seconds to time for database format
  const userDateTime = date + " " + time;
  const guests_number = req.body.guests_number;

  try {
    // Check for existing reservations within 1 hour of requested time excluding current reservation
    const [rows_count_check] = await pool.execute(
      `SELECT COUNT(*) AS count
        FROM reservations
        WHERE DateTime BETWEEN DATE_SUB(?, INTERVAL 1 HOUR)
                                 AND DATE_ADD(?, INTERVAL 1 HOUR)
        AND rid != ?`,
      [userDateTime, userDateTime, rid]
    );

    const reservationCount = rows_count_check[0].count;

    // If the quantity of reservations is under limit of 20, update reservation in database
    if (reservationCount < 20) {
      await pool.execute(
        "UPDATE reservations SET DateTime = ?, guests_number = ? WHERE rid = ?",
        [userDateTime, guests_number, rid]
      );
      res.send("success");
    } else {
      res.send(
        "We are fully booked for the selected time. Please choose another time."
      );
    }
  } catch (err) {
    //  Handle errors
    console.error("SQL Error:", err);
    // send message to appear in login page without replacing it
    res.send("Database error. Please try again later.");
  }
});

app.post("/reservation", requireLogin, async (req, res) => {
  // get date
  const date = req.body.date;

  // format date to YYYY-MM-DD
  const dateObj = new Date(date);
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0"); // months are 0-based
  const day = String(dateObj.getDate()).padStart(2, "0");

  const formatted = `${year}-${month}-${day}`;

  // get time and guests from body
  let time = req.body.time;
  time = time + ":00"; // add seconds to time for database format
  const userDateTime = date + " " + time;
  const guests_number = req.body.guests;

  console.log(req.body.numGuests);

  try {
    // Check for existing reservations within 1 hour of requested time
    const [rows_count_check] = await pool.execute(
      `SELECT COUNT(*) AS count
        FROM reservations
        WHERE DateTime BETWEEN DATE_SUB(?, INTERVAL 1 HOUR)
                                 AND DATE_ADD(?, INTERVAL 1 HOUR)`,
      [userDateTime, userDateTime]
    );

    const reservationCount = rows_count_check[0].count;

    // If the quantity of reservations is under limit of 20, insert new reservation in database
    if (reservationCount < 20) {
      let [rows] = await pool.execute(
        `SELECT rid 
        FROM reservations
        ORDER BY rid desc limit 1`
      );

      // generate new rid
      rid = parseInt(rows[0].rid, 10);

      rid = rid + 1;
      console.log(rid);

      // Insert new reservation into reservations and reserve tables in database
      await pool.execute(
        "INSERT INTO reservations (rid, DateTime, guests_number) VALUES (?, ?, ?)",
        [rid, userDateTime, guests_number]
      );
      await pool.execute("INSERT INTO reserve (username, rid) VALUES (?, ?)", [
        req.session.user.username,
        rid,
      ]);
      res.send("success");
    } else {
      res.send(
        "We are fully booked for the selected time. Please choose another time."
      );
    }
  } catch (err) {
    //  Handle errors
    console.error("SQL Error:", err);
    // send message to appear in login page without replacing it
    res.send("Database error. Please try again later.");
  }
});

app.post("/api/cart/add", (req, res) => {
  // get cart from body
  const cart = req.body;

  // save cart to session
  req.session.cart = cart;

  res.json(req.session.cart || []);
});

app.post("/checkout", async (req, res) => {
  // get date from body
  const date = req.body.date;

  // format date to YYYY-MM-DD
  const dateObj = new Date(date);
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  const formatted = `${year}-${month}-${day}`;

  let time = req.body.time + ":00";
  const userDateTime = date + " " + time;

  // get payment details from body
  const card_type = req.body.type;
  const security_code = req.body.code;
  const number = req.body.cnumber;

  //get total price and order date from body
  const total_price = req.body.total_price;
  const order_date = req.body.checkout_datetime;

  const connection = await pool.getConnection();
  try {
    // Start transaction (used to prevent partial inserts on error)
    await connection.beginTransaction();

    // Generate new oid
    let [rows] = await connection.execute(
      "SELECT oid FROM orders ORDER BY oid DESC LIMIT 1"
    );
    const oid_ex = rows[0]?.oid || "O000";
    const prefix_o = oid_ex[0];
    const numbers_o = oid_ex.slice(1);
    const oid_int = parseInt(numbers_o, 10) + 1;
    const padded_o = String(oid_int).padStart(numbers_o.length, "0");
    const oid = prefix_o + padded_o;

    // Insert order into orders table in database
    await connection.execute(
      "INSERT INTO orders (oid, order_cost, order_date, pickup_time) VALUES (?,?,?,?)",
      [oid, total_price, order_date, userDateTime]
    );

    // Insert user and order into place table in database
    await connection.execute("INSERT INTO place (username, oid) VALUES (?,?)", [
      req.session.user.username,
      oid,
    ]);

    // Insert cart items into contain table in database
    const cart = req.session.cart || [];
    for (const item of cart) {
      const [rowsFood] = await connection.execute(
        "SELECT fid FROM foods WHERE name = ?",
        [item.name]
      );
      if (!rowsFood.length) {
        console.error("No food found for:", item.name);
        continue;
      }
      const fid = rowsFood[0].fid;
      await connection.execute(
        "INSERT INTO contain (oid, fid, num) VALUES (?,?,?)",
        [oid, fid, item.quantity]
      );
    }

    // Generate new pid
    let [rows_pid] = await connection.execute(
      "SELECT pid FROM payment ORDER BY pid DESC LIMIT 1"
    );
    const pid_ex = rows_pid[0]?.pid || "P000";
    const prefix = pid_ex[0];
    const numbers = pid_ex.slice(1);
    const pid_int = parseInt(numbers, 10) + 1;
    const padded = String(pid_int).padStart(numbers.length, "0");
    const pid = prefix + padded;

    // Insert payment information into payment table in database
    await connection.execute(
      "INSERT INTO payment (pid, paid_amount, card_type, card_number, sec_code) VALUES (?,?,?,?,?)",
      [pid, total_price, card_type, number, security_code]
    );

    // Insert order and payment linkage into pay table in database
    await connection.execute("INSERT INTO pay (oid, pid) VALUES (?,?)", [
      oid,
      pid,
    ]);

    // Commit transaction
    await connection.commit();
    //clears cart
    req.session.cart = [];
    res.send("Order Processed");
  } catch (err) {
    //  Handle errors
    await connection.rollback();
    console.error("SQL Error:", err);
    res.send("Database error. Please try again later.");
  } finally {
    // Release connection back to pool
    connection.release();
  }
});

app.post("/register", async (req, res) => {
  // Get user details from body
  const username = req.body.username;
  const password = req.body.password;
  const email = req.body.email;
  const phone_number = req.body.phoneNumber;
  const full_name = req.body.fullName;

  try {
    // Check if username already exists
    const [rows] = await pool.execute(
      "SELECT EXISTS(SELECT 1 FROM customers WHERE username = ?) AS user_exists",
      [username]
    );

    // If username exists, send error message
    if (rows[0].user_exists) {
      res.send("Username already taken. Please choose another.");
    } else {
      // Insert new user into customers table in database
      await pool.execute(
        "INSERT INTO customers (username, password, email, phone_number, full_name) VALUES (?, ?, ?, ?, ?)",
        [username, password, email, phone_number, full_name]
      );
      req.session.user = {
        username: rows[0].username,
      };
      res.send("success");
    }
  } catch (err) {
    //  Handle errors
    console.error("SQL Error:", err);
    res.send("Database error. Please try again later.");
  }
});

app.post("/menu", async (req, res) => {
  // Get item details from body
  const name = req.body.name;
  const price = req.body.price;
  console.log("Received:", name, price);
  console.log("OK");
  try {
    // Initialize cart in session if not present
    if (!req.session.cart) req.session.cart = [];

    // Add item to cart
    req.session.cart.push({
      name: name,
      price: price,
    });

    // Redirect to menu after adding to cart
    res.redirect("/menu");
  } catch (err) {
    //  Handle errors
    console.error("SQL Error:", err);
    res.send("Database error. Please try again later.");
  }
});

app.delete("/api/cart/remove/:index", requireLogin, (req, res) => {
  // Remove item at specified index from cart
  const index = parseInt(req.params.index);
  req.session.cart.splice(index, 1);
  res.status(200).json({ message: "Item removed" });
});
