CREATE TABLE IF NOT EXISTS users(
 id serial PRIMARY KEY, email text UNIQUE NOT NULL, hash text NOT NULL, admin boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS airports(code text PRIMARY KEY, city text NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS airlines(id serial PRIMARY KEY, name text NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS flights(
 id serial PRIMARY KEY, airline int NOT NULL REFERENCES airlines,
 origin text NOT NULL REFERENCES airports, destination text NOT NULL REFERENCES airports,
 day date NOT NULL, departure time NOT NULL, minutes int NOT NULL CHECK(minutes>0),
 price int NOT NULL CHECK(price>0), CHECK(origin<>destination),
 UNIQUE(airline,origin,destination,day,departure));
CREATE TABLE IF NOT EXISTS bookings(
 id serial PRIMARY KEY, owner_id int NOT NULL REFERENCES users, flight int NOT NULL REFERENCES flights,
 fare text NOT NULL, total int NOT NULL CHECK(total>0), active boolean NOT NULL DEFAULT true);
CREATE TABLE IF NOT EXISTS passengers(
 id serial PRIMARY KEY, booking int NOT NULL REFERENCES bookings, fullname text NOT NULL, seat text NOT NULL);
CREATE TABLE IF NOT EXISTS seats(
 flight int REFERENCES flights, seat text NOT NULL, booking int NOT NULL REFERENCES bookings,
 PRIMARY KEY(flight,seat));
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name text NOT NULL DEFAULT '';
