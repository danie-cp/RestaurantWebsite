create database dbms_final;
use dbms_final;

-- Primary Keys (if not already set during CREATE TABLE)
ALTER TABLE customers ADD PRIMARY KEY (username);
ALTER TABLE foods ADD PRIMARY KEY (fid);
ALTER TABLE orders ADD PRIMARY KEY (oid);
ALTER TABLE payment ADD PRIMARY KEY (pid);
ALTER TABLE reservations ADD PRIMARY KEY (rid);

ALTER TABLE place ADD PRIMARY KEY (username, oid);
ALTER TABLE contain ADD PRIMARY KEY (oid, fid);
ALTER TABLE pay ADD PRIMARY KEY (oid, pid);
ALTER TABLE reserve ADD PRIMARY KEY (username, rid);

-- Foreign Keys with ON DELETE CASCADE
ALTER TABLE place
ADD CONSTRAINT fk_place_user FOREIGN KEY (username) REFERENCES customers(username) ON DELETE CASCADE,
ADD CONSTRAINT fk_place_order FOREIGN KEY (oid) REFERENCES orders(oid) ON DELETE CASCADE;

ALTER TABLE contain
ADD CONSTRAINT fk_contain_order FOREIGN KEY (oid) REFERENCES orders(oid) ON DELETE CASCADE,
ADD CONSTRAINT fk_contain_food FOREIGN KEY (fid) REFERENCES foods(fid) ON DELETE CASCADE;

ALTER TABLE pay
ADD CONSTRAINT fk_pay_order FOREIGN KEY (oid) REFERENCES orders(oid) ON DELETE CASCADE,
ADD CONSTRAINT fk_pay_payment FOREIGN KEY (pid) REFERENCES payment(pid) ON DELETE CASCADE;

ALTER TABLE reserve
ADD CONSTRAINT fk_reserve_user FOREIGN KEY (username) REFERENCES customers(username) ON DELETE CASCADE,
ADD CONSTRAINT fk_reserve_reservation FOREIGN KEY (rid) REFERENCES reservations(rid) ON DELETE CASCADE;








