# Luigi's Italian Restaurant Web App

This website provides customers with an interface to browse the menu, place food orders, make table reservations, and manage their personal accounts. The frontend uses HTML, CSS, and JavaScript, while the backend utilizes Node.js/Express. Our database is located in MySQL.

## Features

### Ordering
- **Browse Menu:** View available food items with pricing (Menu page).
- **Shopping Cart:** Add, remove, and update quantities of items in a cart (Cart page).
- **Checkout:** Complete the order with payment information and select a pickup time (Checkout page).
- **Order Management:** Logged-in users can review, edit, and delete past orders (Review Order & Edit Order pages).

### Reservations
- **Make Reservation:** Book a table with time 1:00 PM-8:30 PM and number of guests 1-15 (Reservation page).
- **Manage Reservations:** Edit or delete existing reservations (Reservation Change page).

### User Account
- **Authentication:** Login and registration with validation for passwords, email, and phone numbers (Login and Register Pages).
- **Session Management:** Login information and cart contents are maintained using server-side sessions.

## Installation & Setup

### Prerequisites

- **Node.js**
- **MySQL** Database Server

### Steps

1.  **Clone the Repository**
    Navigate to your target directory. Then run:
    ```bash
    git clone https://github.com/SJUCS/dbms-final-project-team5.git
    ```
    Another option is to clone the repository via the GUI in your favorite IDE/text editor.

3.  **Install Dependencies**
    ```bash
    npm install express mysql2 express-session body-parser
    ```

4.  **Database Configuration**
    - Create a MySQL database.
    - Edit the file `mysql.js` with your database credentials.
    - Use the .csv files found in the repository to create your tables.
    - Execute your SQL schema to create the necessary primary keys and constraints.

5.  **Start the Server**
    ```bash
    npm start
    ```
    There is a script in package.json that allows the above command.
    The application will now be running on port `3000`. Open your browser and navigate to `http://localhost:3000`.

## Project File Structure

- `server.js`: JavaScript; The primary Express.js backend file. Defines routes, middleware, and database operations.
- `menu.html`: HTML; Menu display and adding items to the cart.
- `cart.html`: HTML; Cart view with item removal and quantity update.
- `checkout.html`: HTML; Final checkout and payment form.
- `reservation.html`: HTML; Form for making new table reservations.
- `reservation_change.html`: HTML; Form for editing table reservations.
- `review_order.html`: HTML; Page for a user to view and manage their past orders.
- `edit_order.html`: HTML; Interface to modify the contents or details of an existing order.
- `login.html`: HTML; User login form.
- `register.html`: HTML; User registration form.

- `public/style.css`: CSS; Shared styles for the application's appearance.
- `mysql.js`: JavaScript; Exports the MySQL connection pool object.

## EER Diagram
<img width="946" height="715" alt="Screenshot 2025-12-04 at 3 11 31 PM" src="https://github.com/user-attachments/assets/291296a7-4eb3-4ab0-a4a3-a37eaa9cbb54" />

## Database Constraints
<img width="946" height="509" alt="Screenshot 2025-12-04 200103" src="https://github.com/user-attachments/assets/5203ff30-72bc-40fe-a1a2-5c8e1ac409e6" />
