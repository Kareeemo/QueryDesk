import { tasks } from './tasks.js'
const lines = `
List names ending in a with salaries from 4000 through 8000, highest salary first.|SELECT name FROM employees WHERE name LIKE '%a' AND salary BETWEEN 4000 AND 8000 ORDER BY salary DESC;
Display id and bonus with missing values replaced by -1. Order by id.|SELECT id,coalesce(bonus,-1) FROM employees ORDER BY id;
Show assigned department IDs and total salaries for totals above 7000.|SELECT dept_id,sum(salary) FROM employees WHERE dept_id IS NOT NULL GROUP BY dept_id HAVING sum(salary)>7000;
Return names of departments with no employees using a left join.|SELECT d.name FROM departments d LEFT JOIN employees e ON d.id=e.dept_id WHERE e.id IS NULL;
Show names of staff paid less than the overall mean, by id.|SELECT name FROM employees WHERE salary<(SELECT avg(salary) FROM employees) ORDER BY id;
Create teams(id integer primary key, name unique and required), add a dept_id referencing departments and insert (1, Blue, 10). Read it back.|CREATE TABLE teams(id int PRIMARY KEY,name text UNIQUE NOT NULL);~ALTER TABLE teams ADD COLUMN dept_id int REFERENCES departments(id);~INSERT INTO teams VALUES(1,'Blue',10); SELECT * FROM teams;
Keep a raise of 50 for id 3 but undo a subsequent deletion of all rows with a savepoint. Commit and show all ids and salaries by id.|BEGIN; UPDATE employees SET salary=salary+50 WHERE id=3;~SAVEPOINT s; DELETE FROM employees; ROLLBACK TO s; COMMIT;~SELECT id,salary FROM employees ORDER BY id;
Create view top_staff of names and salaries strictly above 6000. Read it by ascending salary.|CREATE VIEW top_staff AS SELECT name,salary FROM employees WHERE salary>6000;~SELECT * FROM top_staff ORDER BY salary;
Create a temporary name view named shortlist. Replace it to select employees with no bonus. Read in name order and drop safely.|CREATE TEMP VIEW shortlist AS SELECT name FROM employees;~CREATE OR REPLACE TEMP VIEW shortlist AS SELECT name FROM employees WHERE bonus IS NULL;~SELECT * FROM shortlist ORDER BY name; DROP VIEW IF EXISTS shortlist;
Create live_n and materialized saved_n views of employee count. Delete id 6. Show both counts in that order, refresh the snapshot and show it again.|CREATE VIEW live_n AS SELECT count(*) AS n FROM employees;~CREATE MATERIALIZED VIEW saved_n AS SELECT * FROM live_n;~DELETE FROM employees WHERE id=6; SELECT * FROM live_n; SELECT * FROM saved_n;~REFRESH MATERIALIZED VIEW saved_n; SELECT * FROM saved_n;
Define a materialized view means of average salaries by non-null dept_id, initially unpopulated. Populate it, show department and mean ordered by dept_id, and remove it.|CREATE MATERIALIZED VIEW means AS SELECT dept_id,avg(salary) FROM employees WHERE dept_id IS NOT NULL GROUP BY dept_id WITH NO DATA;~REFRESH MATERIALIZED VIEW means; SELECT * FROM means ORDER BY dept_id; DROP MATERIALIZED VIEW means;
Declare an integer variable initialized to 7. Triple it and print just the result.|DO $$ DECLARE x int:=7; BEGIN x:=x*3; RAISE NOTICE '%',x; END; $$;
Use a column-typed variable to fetch employee 2’s bonus and print the value.|DO $$ DECLARE b employees.bonus%TYPE; BEGIN SELECT bonus INTO b FROM employees WHERE id=2; RAISE NOTICE '%',b; END; $$;
Use a row variable to print employee 4 as Ali / 6000.|DO $$ DECLARE r employees%ROWTYPE; BEGIN SELECT * INTO r FROM employees WHERE id=4; RAISE NOTICE '% / %',r.name,r.salary; END; $$;
Read the bonus of id 1. Print Missing for NULL, Large if above 300, otherwise Small.|DO $$ DECLARE b int; BEGIN SELECT bonus INTO b FROM employees WHERE id=1;~IF b IS NULL THEN RAISE NOTICE 'Missing'; ELSIF b>300 THEN RAISE NOTICE 'Large'; ELSE RAISE NOTICE 'Small'; END IF; END; $$;
Use a basic loop to print even numbers 2 to 8 inclusive.|DO $$ DECLARE i int:=2; BEGIN LOOP RAISE NOTICE '%',i; i:=i+2; EXIT WHEN i>8; END LOOP; END; $$;
Use a reverse FOR loop to print 5 down to 2.|DO $$ BEGIN FOR i IN REVERSE 5..2 LOOP RAISE NOTICE '%',i; END LOOP; END; $$;
Use WHILE to sum even numbers from 2 to 10 and print one total.|DO $$ DECLARE i int:=2; n int:=0; BEGIN WHILE i<=10 LOOP n:=n+i; i:=i+2; END LOOP; RAISE NOTICE '%',n; END; $$;
Create PL/pgSQL function paid_above(int) returning the number of employees earning strictly above its input. Test 5000.|CREATE FUNCTION paid_above(p int) RETURNS bigint LANGUAGE plpgsql AS $$~DECLARE n bigint; BEGIN SELECT count(*) INTO n FROM employees WHERE salary>p; RETURN n; END; $$;~SELECT paid_above(5000);
Create PL/pgSQL function staff_name(int) to find a name by id. Show its result for id 5 and drop it.|CREATE FUNCTION staff_name(p int) RETURNS text LANGUAGE plpgsql AS $$~BEGIN RETURN (SELECT name FROM employees WHERE id=p); END; $$;~SELECT staff_name(5); DROP FUNCTION staff_name(int);
Create PL/pgSQL procedure add_bonus(department int, amount int) to increase all bonuses in a department, treating missing bonuses as zero. Call for IT with 90. Return id and bonus for IT by id.|CREATE PROCEDURE add_bonus(p int,amount int) LANGUAGE plpgsql AS $$~BEGIN UPDATE employees SET bonus=coalesce(bonus,0)+amount WHERE dept_id=p; END; $$;~CALL add_bonus(12,90); SELECT id,bonus FROM employees WHERE dept_id=12 ORDER BY id;
Write PL/pgSQL procedure scale(IN factor int, INOUT n int, OUT old_n int). Preserve the old value and multiply n by factor. Call for 3 and 4 then drop.|CREATE PROCEDURE scale(IN factor int,INOUT n int,OUT old_n int) LANGUAGE plpgsql AS $$~BEGIN old_n:=n; n:=n*factor; END; $$; CALL scale(3,4,NULL); DROP PROCEDURE scale(int,int);
Measure the directory lookup of id 982 with EXPLAIN ANALYZE before and after creating an index on id.|EXPLAIN ANALYZE SELECT * FROM directory WHERE id=982;~CREATE INDEX ix ON directory(id);~EXPLAIN ANALYZE SELECT * FROM directory WHERE id=982;
Create an index for filtering department then ordering by email. Explain the first five addresses in department 14. Rebuild and drop the index.|CREATE INDEX ix ON directory(dept_id,email);~EXPLAIN SELECT email FROM directory WHERE dept_id=14 ORDER BY email LIMIT 5; REINDEX INDEX ix; DROP INDEX ix;
Return the id column for page 4 with seven rows per page, descending by id.|SELECT id FROM directory ORDER BY id DESC LIMIT 7 OFFSET 21;
Continue a descending cursor after 105. Give the next six IDs only.|SELECT id FROM directory WHERE id<105 ORDER BY id DESC LIMIT 6;
Map a Project entity to projects with identity key id and required title up to 80 characters.|@Entity @Table(name="projects")~public class Project {~ @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Integer id;~ @Column(nullable=false,length=80) private String title;~}
Map many orders to one customer with customer_id on Order. Include the inverse collection.|// Order~@ManyToOne @JoinColumn(name="customer_id") private Customer customer;~// Customer~@OneToMany(mappedBy="customer") private List<Order> orders;
Map a unique locker per student with student_id on Locker. Include both sides.|// Locker~@OneToOne @JoinColumn(name="student_id",unique=true) private Student student;~// Student~@OneToOne(mappedBy="student") private Locker locker;
Map both sides of Author and Book using author_book with author_id and book_id. Authors can share books.|// Author~@ManyToMany @JoinTable(name="author_book",joinColumns=@JoinColumn(name="author_id"),inverseJoinColumns=@JoinColumn(name="book_id")) private Set<Book> books;~// Book~@ManyToMany(mappedBy="books") private Set<Author> authors;
Using an existing EntityManager em, persist a new department named Finance in a resource-local transaction.|em.getTransaction().begin();~Department d = new Department(); d.setName("Finance");~em.persist(d);~em.getTransaction().commit();
Show only names of students with GPA below 3.9. Exclude _id.|db.students.find({gpa:{$lt:3.9}},{name:1,_id:0})
Skip the first two students ordered by increasing GPA, then take one.|db.students.find().sort({gpa:1}).skip(2).limit(1)
Find students with SQL skills living in Cairo.|db.students.find({"address.city":"Cairo",skills:"SQL"})
Count students with Java and GPA lower than 3.5.|db.students.countDocuments({skills:"Java",gpa:{$lt:3.5}})
In an empty mydb insert Noor with salary 5100 and Ali with salary 8000 together. Find Ali by name.|use mydb~db.employees.insertMany([{name:"Noor",salary:5100},{name:"Ali",salary:8000}]);~db.employees.findOne({name:"Ali"})
Find employees earning from 5500 to 7500 inclusive.|db.employees.find({salary:{$gte:5500,$lte:7500}})
Increase Adam’s salary by 250 using an increment.|db.employees.updateOne({name:"Adam"},{$inc:{salary:250}})
Remove all employees earning below 6000.|db.employees.deleteMany({salary:{$lt:6000}})
Return the two highest paid IT employees.|db.employees.find({department:"IT"}).sort({salary:-1}).limit(2)
Show names only of staff in HR or earning above 10000, excluding _id.|db.employees.find({$or:[{department:"HR"},{salary:{$gt:10000}}]},{name:1,_id:0})
For salaries strictly greater than 5500, calculate payroll per department in a field called payroll.|db.employees.aggregate([{$match:{salary:{$gt:5500}}},{$group:{_id:"$department",payroll:{$sum:"$salary"}}}])
Add SQL to all students without duplicates. Remove Java from Saif.|db.students.updateMany({},{$addToSet:{skills:"SQL"}});~db.students.updateOne({name:"Saif"},{$pull:{skills:"Java"}})
Declare an employee index with department ascending and name descending.|db.employees.createIndex({department:1,name:-1})
Find the highest average salary by department. Return one group with field mean.|db.employees.aggregate([{$group:{_id:"$department",mean:{$avg:"$salary"}}},{$sort:{mean:-1}},{$limit:1}])
`
  .trim()
  .split('\n')
export const bank = lines.map((line, i) => {
  let [q, a] = line.split('|')
  return { ...tasks[i], q, a: a.replaceAll('~', '\n'), variant: true }
})
