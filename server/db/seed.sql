INSERT INTO airports VALUES ('ALA','Almaty'),('NQZ','Astana'),('CIT','Shymkent'),('SCO','Aktau'),('DXB','Dubai'),('IST','Istanbul'),('JFK','New York'),('GUW','Atyrau'),('AKX','Aktobe'),('TAS','Tashkent'),('ICN','Seoul'),('BKK','Bangkok'),('CDG','Paris');
INSERT INTO airlines(name) VALUES ('Air Astana'),('FlyArystan'),('SCAT');
INSERT INTO flights(airline,origin,destination,day,departure,minutes,price)
SELECT a.id,x.code,y.code,current_date+d,
 time '08:15'+(a.id-1)*interval '5 hours',
 CASE WHEN 'JFK' IN (x.code,y.code) THEN 840 WHEN x.code IN ('CDG','BKK','ICN') OR y.code IN ('CDG','BKK','ICN') THEN 430 WHEN 'IST' IN (x.code,y.code) THEN 350 WHEN 'DXB' IN (x.code,y.code) THEN 280 ELSE 105 END,
 (CASE WHEN 'JFK' IN (x.code,y.code) THEN 295000 WHEN x.code IN ('CDG','BKK','ICN') OR y.code IN ('CDG','BKK','ICN') THEN 168900 WHEN 'IST' IN (x.code,y.code) THEN 109000 WHEN 'DXB' IN (x.code,y.code) THEN 87900 ELSE 18990 END)
 + CASE a.id WHEN 1 THEN 13460 WHEN 2 THEN 0 ELSE 5790 END + (d%5)*500
FROM airports x CROSS JOIN airports y CROSS JOIN airlines a CROSS JOIN generate_series(0,90) d
WHERE x.code<>y.code;
