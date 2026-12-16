import { tasks } from './tasks.js'
export const intro = [
  'SQL works on tables. A row is one record and a column is one attribute. First identify what to return, which table contains it and which rows qualify.',
  'A view gives a saved query a name. A regular view reads current data. A materialized view keeps a copy of the results until you refresh it.',
  'PL/pgSQL adds variables and decisions to SQL. Use DO for a one-off block, a function for a reusable calculation and a procedure for an action.',
  'A query plan tells you how PostgreSQL finds rows. An index can reduce the search. Pagination controls how many rows reach the user at a time.',
  'Hibernate maps Java objects to database rows. Identify the entities, then ask how many records can be linked and which table holds the foreign key.',
  'MongoDB stores documents inside collections. In find(filter, projection), the first object chooses documents and the second chooses fields.',
  'In mongosh, begin with db.collection.method(...). Decide whether you need to create, read, update, delete or summarize documents.',
]
const rows = `
Find staff whose name starts with M, highest pay first.|SELECT name,salary~FROM employees~WHERE name §LIKE§ 'M%'~ORDER BY salary §DESC§;|name and salary are the output columns. FROM selects the table.|M% allows any ending. DESC puts larger amounts first.|Mona · 8000
Calculate annual pay including one optional bonus for employee 2.|SELECT salary*12 + §COALESCE§(bonus,0) AS annual~FROM employees §WHERE§ id=2;|Multiply the monthly amount before adding the one-time bonus.|COALESCE uses zero only for a missing bonus. AS labels the result.|48300
Which departments have a maximum salary above 6500?|SELECT dept_id, max(salary)~FROM employees~§GROUP BY§ dept_id~§HAVING§ max(salary)>6500;|Group by the value you want one row per. max finds the largest amount in each group.|A test on that maximum belongs in HAVING because the group must exist first.|Department 12 · 8000
Show every employee with a department name if available.|SELECT e.name,d.name AS department~FROM employees e~§LEFT JOIN§ departments d~ §ON§ d.id=e.dept_id~ORDER BY e.id;|e and d are short table names. The ON clause pairs the employee foreign key with a department key.|LEFT keeps employees who have no match. Reverse the tables to preserve departments instead.|Six rows including Noor with a NULL department
Who earns the highest salary?|SELECT name FROM employees~WHERE salary = (§SELECT§ §max§(salary) FROM employees);|Find the largest amount inside parentheses first.|Compare each salary with that one amount. This keeps all ties.|Mona
Build an awards table linked to staff and add a note.|CREATE TABLE awards (~ id int GENERATED ALWAYS AS IDENTITY §PRIMARY KEY§,~ employee_id int §REFERENCES§ employees(id),~ amount int CHECK(amount>0)~);~ALTER TABLE awards ADD COLUMN note text;~INSERT INTO awards(employee_id,amount) VALUES(1,100);~SELECT * FROM awards;|IDENTITY supplies the ID. A primary key identifies a row. REFERENCES checks that a parent exists.|CHECK restricts the amount. ALTER changes the structure. INSERT supplies the values in column order.|One award for employee 1, with a NULL note
Keep a new bonus but undo a salary cut.|BEGIN;~UPDATE employees SET bonus=90 WHERE id=3;~§SAVEPOINT§ keep_bonus;~UPDATE employees SET salary=0 WHERE id=3;~§ROLLBACK TO§ keep_bonus;~COMMIT;~SELECT bonus,salary FROM employees WHERE id=3;|BEGIN groups the changes. Place the savepoint after the change to keep.|Rollback to the marker undoes only the second UPDATE. COMMIT confirms the rest.|90 and 7000
Save a list of Sales staff as sales_team. Read their names in alphabetical order.|§CREATE VIEW§ sales_team §AS§~SELECT name FROM employees~WHERE dept_id=10;~~SELECT * FROM sales_team ORDER BY name;|“Sales staff” means employees with dept_id 10. Write that SELECT first.|“Save a list” means prefix it with CREATE VIEW and a name. A second SELECT reads the saved query.|One row · Ali
Save a temporary list of IDs, narrow it to staff receiving bonuses and remove it.|CREATE TEMP VIEW ids AS SELECT id FROM employees;~CREATE §OR REPLACE§ TEMP VIEW ids AS~SELECT id FROM employees WHERE bonus IS NOT NULL;~SELECT * FROM ids ORDER BY id;~DROP VIEW §IF EXISTS§ ids;|Temporary objects last for this session. Keep the same output column when replacing the query.|IS NOT NULL finds recorded bonuses. IF EXISTS avoids an error if the object is already gone.|IDs 2, 3 and 5
Compare a live bonus with a saved copy after an edit.|CREATE VIEW live_bonus AS~SELECT bonus FROM employees WHERE id=2;~CREATE §MATERIALIZED VIEW§ copy_bonus AS SELECT * FROM live_bonus;~UPDATE employees SET bonus=900 WHERE id=2;~SELECT * FROM live_bonus;~SELECT * FROM copy_bonus;~§REFRESH§ MATERIALIZED VIEW copy_bonus;~SELECT * FROM copy_bonus;|Build both views before the update so they start at 300.|Read both before refreshing. The stored copy still holds 300 until you explicitly rebuild it.|900 → 300 → 900
Define a snapshot of maximum pay now and populate it later.|CREATE MATERIALIZED VIEW peak AS~SELECT max(salary) AS pay FROM employees~§WITH NO DATA§;~§REFRESH MATERIALIZED VIEW§ peak;~SELECT * FROM peak;~DROP MATERIALIZED VIEW peak;|WITH NO DATA creates the definition without computing the rows.|Even the first read needs a refresh. DROP removes the snapshot only.|8000
Take 5, add 2 and display the result once.|DO $$~§DECLARE§ n int := 5;~BEGIN~  n := n + 2;~  §RAISE NOTICE§ 'Total %', n;~END;~$$;|DO starts a one-time block. Dollar quotes enclose its body. DECLARE creates an integer before BEGIN.|:= changes the variable. % inserts its value into the message. Close each statement and the block.|Total 7
Read employee 1’s name and print it.|DO $$~DECLARE person employees.name%§TYPE§;~BEGIN~  SELECT name §INTO§ person FROM employees WHERE id=1;~  RAISE NOTICE '%',person;~END;~$$;|%TYPE takes the column’s data type so the variable will fit.|INTO stores the selected value. Without it a bare SELECT has no destination inside this block.|Ahmed
Read department 10 as a record and print its name.|DO $$~DECLARE d departments%§ROWTYPE§;~BEGIN~  SELECT * §INTO§ d FROM departments WHERE id=10;~  RAISE NOTICE '%',d.name;~END;~$$;|SELECT * returns all columns so choose a row variable.|Use a dot to read a single field from the stored record.|Sales
Classify a score of 72 as A from 85, B from 70 or C below 70.|DO $$~DECLARE score int := 72;~BEGIN~  IF score>=85 THEN RAISE NOTICE 'A';~  §ELSIF§ score>=70 THEN RAISE NOTICE 'B';~  ELSE RAISE NOTICE 'C';~  §END IF§;~END;~$$;|Check the highest cutoff first. Each condition needs THEN.|Only one branch runs. Close the condition before closing the outer block.|B
Print a countdown from 3 to 1.|DO $$~DECLARE i int := 3;~BEGIN~  LOOP~    RAISE NOTICE '%',i;~    i := i-1;~    §EXIT WHEN§ i=0;~  §END LOOP§;~END;~$$;|A basic loop enters immediately. Print before decreasing the counter.|Exit at zero to avoid printing zero or looping forever.|3, 2, 1
Insert three consecutive ticket numbers starting at 4.|CREATE TABLE tickets(id int);~DO $$~BEGIN~  §FOR§ n §IN§ 4..6 LOOP~    INSERT INTO tickets VALUES(n);~  END LOOP;~END;~$$;~SELECT * FROM tickets ORDER BY id;|An integer FOR loop supplies its own counter and includes both endpoints.|Each pass inserts the current value. Query the table after the block.|4, 5, 6
Multiply 1 through 4 to compute a factorial.|DO $$~DECLARE n int := 1; product int := 1;~BEGIN~  §WHILE§ n<=4 LOOP~    product := product*n;~    n §:=§ n+1;~  END LOOP;~  RAISE NOTICE '%', product;~END;~$$;|Use one as the initial product. WHILE tests the counter before each pass.|Increase n every pass. Print outside the loop for one final answer.|24
Create a function that returns total pay for a given department. Test Sales.|CREATE FUNCTION total_pay(p_dept int)~§RETURNS§ bigint LANGUAGE plpgsql AS $$~DECLARE result bigint;~BEGIN~  SELECT sum(salary) §INTO§ result~  FROM employees WHERE dept_id=p_dept;~  §RETURN§ result;~END;~$$;~SELECT total_pay(10);|“Given department” becomes an integer parameter. Total pay means SUM of the matching salaries. SUM of integers returns bigint.|RETURNS declares a type. INTO captures the result. RETURN sends it back. SELECT tests it. For headcount use COUNT(*) instead.|6000 for Sales. Change 10 to 12 to see 20000.
Create a function to look up a department name and remove it after use.|CREATE FUNCTION dept_name(p_id int) RETURNS text~§LANGUAGE§ plpgsql AS $$~DECLARE v text;~BEGIN~  SELECT name INTO v FROM departments WHERE id=p_id;~  RETURN v;~END;~$$;~SELECT dept_name(12);~§DROP FUNCTION§ dept_name(int);|This lookup returns one text value. Use a distinct parameter name to keep it separate from the column.|Call the function in a SELECT. Drop by its name and argument type.|IT
Write an action that replaces one employee’s bonus.|CREATE §PROCEDURE§ set_bonus(IN who int, IN amount int)~LANGUAGE plpgsql AS $$~BEGIN~  UPDATE employees SET bonus=amount WHERE id=who;~END;~$$;~§CALL§ set_bonus(1,400);~SELECT bonus FROM employees WHERE id=1;|An action uses a procedure. IN brings values into the procedure. Restrict UPDATE with WHERE.|CALL performs the action. A separate SELECT checks the change.|400
Subtract an input fee from a running balance and return a low-balance flag.|CREATE PROCEDURE charge(IN fee int, §INOUT§ cash int, §OUT§ low boolean)~LANGUAGE plpgsql AS $$~BEGIN~  cash := cash-fee;~  low := cash<10;~END;~$$;~CALL charge(4,12,NULL);|IN is read as input. INOUT accepts and returns the balance. OUT only provides an answer.|Pass NULL for the output position in this SQL call. The returned row includes both outputs.|8 and true
Inspect a lookup by ID before and after adding a B-tree.|§EXPLAIN ANALYZE§ SELECT * FROM directory WHERE id=75;~§CREATE INDEX§ by_id ON directory(id);~EXPLAIN ANALYZE SELECT * FROM directory WHERE id=75;|EXPLAIN shows a plan. ANALYZE runs it and reports actual work. Run the same lookup twice.|The index gives the planner a way to find a specific ID. Check the scan names before comparing times.|Usually a sequential scan followed by an index scan
Support sorting email addresses within one department.|CREATE INDEX by_mail ON directory(dept_id,email);~EXPLAIN SELECT * FROM directory WHERE dept_id=7 ORDER BY email;~§REINDEX INDEX§ by_mail;~§DROP INDEX§ by_mail;|Put the fixed department before the column used for sorting.|REINDEX rebuilds an existing index. DROP removes it. Extra indexes add storage and write costs.|Look for by_mail in the plan
Return the third page of four IDs per page.|SELECT id FROM directory~ORDER BY id~§LIMIT§ 4 §OFFSET§ 8;|Page one skips nothing. Page three skips two whole pages, or 2 × 4 rows.|ORDER BY stabilizes the page. LIMIT is the number to return.|9, 10, 11, 12
Continue from ID 8 with four more IDs.|SELECT id FROM directory~§WHERE§ id > 8~§ORDER BY§ id LIMIT 4;|Start strictly after the last key. No need to count skipped rows.|Match the direction of comparison to the ordering. Use a unique key to avoid ambiguous ties.|9, 10, 11, 12
Map a Skill entity with an auto-generated ID and required label.|§@Entity§~@Table(name="skills")~public class Skill {~  §@Id§ @GeneratedValue(strategy=GenerationType.IDENTITY)~  private Integer id;~  @Column(nullable=false) private String label;~  public Skill() {}~}|The class represents a table and each instance represents one row. Put the class annotations first.|Mark the primary key, then map the required field. Include a no-argument constructor.|skills table with generated id and required label
Many books belong to one author. Map both sides.|// Book~§@ManyToOne§~@JoinColumn(name="author_id")~private Author author;~~// Author~§@OneToMany§(mappedBy="author")~private List<Book> books;|Each book points to one author, so Book stores the author_id column.|Author has a collection. mappedBy names the Java field author on Book.|One foreign key in books
A passport has one owner. Map the unique association and its inverse.|// Passport~§@OneToOne§~@JoinColumn(name="person_id",unique=true)~private Person person;~// Person~@OneToOne(§mappedBy§="person")~private Passport passport;|The passport holds the foreign key. Uniqueness prevents a second passport sharing the same person.|The inverse field points to the owning property by its Java name.|One unique foreign key in passports
Students attend many courses and a course accepts many students.|// Student~§@ManyToMany§~§@JoinTable§(name="enrolment",~ joinColumns=@JoinColumn(name="student_id"),~ inverseJoinColumns=@JoinColumn(name="course_id"))~private Set<Course> courses;~// Course~@ManyToMany(mappedBy="courses")~private Set<Student> students;|Both sides hold collections, so introduce a table of key pairs.|The owner supplies its key first. The inverse side names the owning collection.|enrolment(student_id, course_id)
Persist a skill with an existing persistence unit called Training.|EntityManagerFactory f = Persistence.createEntityManagerFactory("Training");~EntityManager em = f.createEntityManager();~em.getTransaction().§begin§();~Skill s = new Skill();~s.setLabel("SQL");~em.§persist§(s);~em.getTransaction().commit();~em.close(); f.close();|Register the entity in META-INF/persistence.xml with a PostgreSQL JDBC URL. Match the unit name in Java.|Begin a transaction before persist. Commit before closing. The example assumes a setter exists.|One new row in skills
Show only the names of CS students.|db.students.§find§({major:"CS"},~ {name:1,§_id§:0})|The first object filters documents. The second selects fields.|A 1 includes a field. _id is included by default, so explicitly turn it off.|Saif and Omar
Return the second student alphabetically.|db.students.find().sort({name:1}).§skip§(1).§limit§(1)|Sort ascending using 1. Skipping one passes the first document.|Limit the remaining cursor to one document.|Saif
Find a SQL learner in Giza.|db.students.§find§({"§address.city§":"Giza",skills:"SQL"})|Use a quoted dotted path to reach a nested field.|Multiple keys require both conditions. An array can match one element.|Omar
Count students studying CS or AI with a GPA above 3.5.|db.students.§countDocuments§({major:{$in:["CS","AI"]},gpa:{§$gt§:3.5}})|$in accepts any listed major. $gt excludes the boundary.|countDocuments returns a number instead of a list.|2
Create a practice employee in mydb and find them.|use mydb~db.employees.§insertOne§({name:"Lina",salary:7000});~db.employees.§findOne§({name:"Lina"})|use selects a database. A write creates the collection if needed.|insertOne takes an object. For multiple people pass an array to insertMany. findOne takes a filter.|Lina with salary 7000
Find staff paid below 5500.|db.employees.§find§({salary:{§$lt§:5500}})|Put the field name outside the comparison object.|$lt means strictly less. $lte includes the boundary.|Adam
Change Adam’s role to Analyst.|db.employees.§updateOne§({name:"Adam"},~ {§$set§:{role:"Analyst"}})|The first object locates the document. The second describes changes.|$set assigns a new value without replacing the other fields.|One match · Adam becomes Analyst
Remove only the employee called Hana.|db.employees.§deleteOne§({§name§:"Hana"})|First test the same filter with find. Check the spelling and case.|deleteOne removes a single match. An empty deleteMany filter would remove everyone.|One deletion · five employees left
Find the two lowest salaries.|db.employees.find().§sort§({salary:1}).§limit§(2)|An empty filter allows every document.|1 means low to high. To get highest first use -1.|Adam and Sarah Ahmed
Find HR or Sales staff and hide their IDs.|db.employees.find({§$or§:[{department:"HR"},{department:"Sales"}]},~ {§_id§:0})|Put alternatives in an array. Each array entry is a complete filter.|The second argument excludes a field from every result.|Noor and Hana without _id
Count students per major after filtering GPA to 3.5 or above.|db.students.aggregate([~ {§$match§:{gpa:{$gte:3.5}}},~ {§$group§:{_id:"$major",n:{§$sum§:1}}}~])|Filter before grouping. The dollar prefix on "$major" reads the field from each document.|Each student contributes one to the group. For a total of values, replace 1 with a field reference.|CS · 1 and AI · 1
Append a skill to Saif, then remove Java.|db.students.updateOne({name:"Saif"},{§$push§:{skills:"SQL"}});~db.students.updateOne({name:"Saif"},{§$pull§:{skills:"Java"}})|$push appends even if a duplicate exists. $addToSet adds only a new value.|$pull removes matching items. $pop uses 1 for last or -1 for first.|Saif has only SQL
Plan an index for people within a department ordered by highest salary.|db.employees.§createIndex§({department:1,§salary§:-1})|Index the equality field first, followed by the sort field.|-1 matches descending order. In mongosh, inspect a query with explain("executionStats").|A compound index definition, simulated here
Find the department with the largest total salary.|db.employees.aggregate([~ {§$group§:{_id:"$department",pay:{$sum:"$salary"}}},~ {§$sort§:{pay:-1}},~ {$limit:1}~])|Group by department. Sum the salary field for each group rather than counting rows.|Order the computed totals before taking the first one.|IT · 30500
`
  .trim()
  .split('\n')
if (rows.length !== tasks.length) throw Error('lesson count ' + rows.length)
export const lessons = rows.map((r) => {
  let [question, template, first, second, expect] = r.split('|')
  template = template.replaceAll('~', '\n')
  return {
    question,
    template,
    first,
    second,
    expect,
    code: template.replaceAll('§', ''),
  }
})
export const concepts = `
A query asks a table for information. SELECT picks columns, WHERE chooses rows and ORDER BY arranges the answer.
NULL means a value is missing. Adding it to a number gives NULL, so decide what fallback makes sense before calculating.
“Per department” asks for one result per group. WHERE removes rows before calculation. HAVING removes groups afterward.
A join pairs rows using matching keys. When the question says “all, even with no match,” put the side you must keep on the left.
A subquery answers a smaller question inside a larger one. To find people above a threshold you first need to calculate, put that calculation in parentheses.
A table definition describes valid records. Keys identify or link rows, constraints reject bad values and ALTER changes the structure.
A transaction groups edits. A savepoint marks a place to return to without losing earlier changes in the same transaction.
A regular view is a named SELECT. Choose it when the same question comes up often and the answer should follow changes to the underlying rows.
A temporary view disappears when the session ends. Replacing it changes what the query asks. Dropping it removes the saved query.
A materialized view saves the rows from a query. It can speed repeated reads, but those rows can become stale. A refresh runs the query again.
A materialized view can be defined before its first calculation. An unpopulated snapshot must be refreshed before it can be read.
Use a DO block when you need local variables or decisions just once. PL/pgSQL is the procedural language inside the block. Its local variables disappear afterward.
To calculate with one database value, first bring it into a local variable. %TYPE keeps its type aligned with the original column.
To work with several fields from a single row, use one record variable instead of separate variables for every column.
IF chooses one path. ELSIF tests another condition only if all earlier conditions failed. ELSE handles anything left over.
A LOOP repeats until told to stop. Choose it when you want at least one pass and can decide when to exit inside the body.
A FOR loop repeats once per counter value. Use it when you know the start and end before the loop begins.
WHILE repeats only while a condition stays true. It can run zero times. Decide which variable will make the condition false.
A function is a named calculation. When a question says “for a given department,” the department is an input, not a fixed number. Decide what one answer the function returns.
A lookup function turns a key into a value. Define it once and reuse it for a single key or for every row of a query.
A procedure is a named action. If the task asks you to change rows and then call the routine, define a procedure and invoke it with CALL.
Each parameter has a direction. IN brings a value in, OUT sends a result out and INOUT does both using the same variable.
An index is a separate search structure. A sequential scan examines table rows, while an index can point to matches. Use the plan to see which strategy PostgreSQL actually chose.
A composite index orders several columns together. Put the field constrained by equality first, then the field used to order those matches.
Offset pagination is for jumping to a page number. Calculate how many rows came before this page and how many you want to see.
Keyset pagination continues after the last value you saw. It works best with a stable, unique sort key that has an index.
An entity is a Java class whose objects can be stored as rows. Annotations tell Hibernate which table, key and columns to use.
One parent can have many children. Each child stores a reference to its parent and the parent can expose a collection of children.
In a one-to-one relationship, each side can have at most one match. A unique foreign key prevents several rows sharing the same partner.
A many-to-many relationship needs a separate table of key pairs. Decide which Java side defines this join table before writing either collection.
Seeding means inserting initial records through the application. A persistence unit names the connection settings and entities. An EntityManager writes the objects.
A MongoDB document is a record of named fields. A filter selects documents. A projection selects the fields you see inside each match.
A MongoDB cursor represents matching documents. Sort them, skip earlier matches and limit how many you read.
A document can contain another document or a list. Use a dotted path for a nested value and a membership test for a list.
Use countDocuments when the question asks “how many” rather than asking you to return every matching document.
A collection contains documents. Select the database first, then choose insertOne for one object or insertMany for an array.
To compare a number with a limit, nest a comparison operator under the field. “Strictly above” and “at least” treat the boundary differently.
An update has two parts. First select the document to change. Then describe how each field should change.
A deletion removes the matching document. Check the filter before deciding whether to remove one match or every match.
“Top” and “bottom” combine an ordering decision with a limit. Choose the sort direction before deciding how many to keep.
“Either” means at least one condition must hold. Keep the list of alternatives separate from the fields you want to hide.
An aggregation is an ordered list of stages. A filter narrows the input and a group turns similar documents into one summary.
Array updates change members of a list. Choose whether duplicates are allowed and whether removal is by value or position.
A compound index orders fields in sequence. In a query with an exact match and a sort, place the equality field before the sort field.
To rank groups, first calculate the value for each group. Sort the new documents by that calculated field, then take the best ones.
`
  .trim()
  .split('\n')
