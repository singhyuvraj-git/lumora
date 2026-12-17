import type { SeedCourse } from "./school";

export const COLLEGE_COURSES: SeedCourse[] = [
  {
    slug: "data-structures-and-algorithms-year-2",
    title: "Data Structures & Algorithms (Year 2)",
    subtitle: "Stacks, queues, trees, binary search trees, and efficient sorting algorithms",
    description:
      "A second-year undergraduate computer science course covering linear ADTs, hierarchical tree structures, traversal algorithms, Binary Search Trees, and asymptotic sorting.",
    level: "COLLEGE",
    levelLabel: "B.Tech / B.Sc · Year 2",
    yearMin: 2,
    yearMax: 2,
    categorySlug: "computer-science",
    difficulty: "INTERMEDIATE",
    learningObjectives: [
      "Analyse time and space complexity for stacks, queues, and linked lists",
      "Implement preorder, inorder, postorder, and level-order tree traversals",
      "Perform search, insertion, and deletion on Binary Search Trees",
      "Compare Merge Sort and Quick Sort across best, average, and worst cases",
    ],
    prerequisites: ["Programming in C/C++/Java/Python", "Basic asymptotic notation (Big-O)"],
    estimatedHours: 10,
    tags: ["dsa", "data structures", "algorithms", "trees", "bst", "sorting", "year 2"],
    coverHue: 192,
    modules: [
      {
        title: "Linear Structures",
        summary: "Arrays, linked lists, stacks, and queues as foundational ADTs.",
        topics: [
          {
            title: "Stacks & Queues",
            slug: "stacks-and-queues",
            summary: "LIFO vs FIFO semantics, array vs linked implementations, and classic applications.",
            examImportance: "HIGH",
            keyTerms: ["LIFO", "FIFO", "Circular queue", "Postfix evaluation"],
            quizTitle: "Stacks & Queues Quiz",
            lesson: {
              title: "Stacks and Queues: LIFO vs FIFO",
              estimatedMinutes: 12,
              contentMarkdown: `## Abstract Data Types: Stack and Queue

Linear structures organise elements sequentially, but restrict **where** insertions and deletions occur to guarantee $O(1)$ operations.

### Stack (Last-In, First-Out — LIFO)
All insertions (\`push\`) and deletions (\`pop\`) happen at a single end called the **top**.
- **Core operations:** \`push(x)\`, \`pop()\`, \`peek()\`, \`isEmpty()\` — all $O(1)$.
- **Classic applications:** Function call stack, undo/redo buffers, balanced parentheses checking, infix-to-postfix conversion.

### Queue (First-In, First-Out — FIFO)
Insertions (\`enqueue\`) occur at the **rear**, while deletions (\`dequeue\`) occur at the **front**.
- **Circular Array Queue:** A naive linear array wastes freed slots at the front. Using modular arithmetic \`rear = (rear + 1) % N\` reuses empty slots in $O(1)$ time.
- **Applications:** CPU scheduling, BFS graph traversal, printer spoolers.

\`\`\`mermaid
flowchart LR
  subgraph Stack["Stack (LIFO)"]
    direction TB
    S1["Top -> 30"] --> S2["20"] --> S3["10"]
  end
  subgraph Queue["Queue (FIFO)"]
    direction LR
    QF["Front: 10"] --> Q2["20"] --> QR["Rear: 30"]
  end
\`\`\`

> **Complexity Check:** Both array-backed (amortised or fixed) and singly-linked-list implementations achieve $O(1)$ time for push, pop, enqueue, and dequeue—provided a \`tail\` pointer is maintained for the queue.`,
              resources: [
                {
                  provider: "NPTEL",
                  title: "NPTEL Data Structures and Algorithms Courses",
                  url: "https://nptel.ac.in/courses",
                },
                {
                  provider: "MIT OCW",
                  title: "MIT OpenCourseWare — Introduction to Algorithms",
                  url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/",
                },
              ],
            },
            questions: [
              {
                prompt: "Which data structure is used internally by a breadth-first search (BFS) on a graph?",
                options: ["Stack", "Queue", "Priority Queue only", "Binary Search Tree"],
                correctIndex: 1,
                explanation: "BFS explores vertices level by level in FIFO order, which requires a Queue.",
              },
              {
                prompt: "In a circular array queue of capacity N, which condition correctly advances the rear index?",
                options: ["rear = rear + 1", "rear = (rear + 1) % N", "rear = (rear - 1) % N", "rear = N - 1"],
                correctIndex: 1,
                explanation: "Modular wrap-around (rear + 1) % N reuses freed positions at the front.",
              },
              {
                prompt: "What is the worst-case time complexity of popping an element from a stack implemented with a singly linked list?",
                options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
                correctIndex: 0,
                explanation: "Removing from the head of a singly linked list only reassigns the head pointer in O(1).",
              },
              {
                prompt: "Evaluate the postfix expression: 5 3 + 2 *",
                options: ["11", "16", "13", "30"],
                correctIndex: 1,
                explanation: "5 + 3 = 8 is pushed, then 8 * 2 = 16.",
              },
            ],
          },
        ],
      },
      {
        title: "Trees",
        summary: "Tree terminology, recursive traversals, and Binary Search Trees.",
        topics: [
          {
            title: "Tree Terminology & Properties",
            slug: "tree-terminology-properties",
            summary: "Root, height, depth, degree, and structural bounds of binary trees.",
            examImportance: "MEDIUM",
            keyTerms: ["Root", "Height vs Depth", "Full binary tree", "Complete binary tree"],
            quizTitle: "Tree Terminology Quiz",
            lesson: {
              title: "Tree Terminology and Binary Tree Properties",
              estimatedMinutes: 11,
              contentMarkdown: `## Hierarchical Data: Why Trees?

Arrays and linked lists force a trade-off between $O(1)$ indexing and $O(1)$ insertion. **Trees** represent hierarchical relationships (file systems, DOM trees, syntax ASTs) and allow logarithmic-time search when balanced.

## Essential Terminology

- **Root:** The single top node with no parent.
- **Leaf (External node):** A node with zero children.
- **Depth of a node:** Number of edges from the root down to that node (root has depth $0$).
- **Height of a tree:** Number of edges on the longest path from the root to a leaf.

\`\`\`mermaid
flowchart TD
  R["10 (Root, depth 0)"] --> L["5 (Internal)"]
  R --> RG["15 (Leaf)"]
  L --> LL["2 (Leaf)"]
  L --> LR["7 (Leaf)"]
\`\`\`

## Key Binary Tree Bounds

In a **binary tree**, each node has at most $2$ children (left and right):
- Maximum nodes at level $i$ (root at level $0$): $2^i$.
- Maximum nodes in a binary tree of height $h$: $2^{h+1} - 1$.
- Minimum height of a binary tree with $n$ nodes: $\\lfloor \\log_2 n \\rfloor$.
- In any non-empty **full binary tree** (every node has $0$ or $2$ children), if there are $L$ leaves, there are $L - 1$ internal nodes.`,
              resources: [
                {
                  provider: "NPTEL",
                  title: "NPTEL — Trees and Binary Trees",
                  url: "https://nptel.ac.in/courses",
                },
              ],
            },
            questions: [
              {
                prompt: "What is the maximum number of nodes in a binary tree of height h (where height of a single root node is 0)?",
                options: ["2^h", "2^(h+1) - 1", "2^h - 1", "2h + 1"],
                correctIndex: 1,
                explanation: "Summing 2^0 + 2^1 + ... + 2^h yields 2^(h+1) - 1.",
              },
              {
                prompt: "What is the minimum possible height of a binary tree containing 15 nodes?",
                options: ["2", "3", "4", "14"],
                correctIndex: 1,
                explanation: "A complete binary tree of height 3 holds up to 2^4 - 1 = 15 nodes (⌊log₂ 15⌋ = 3).",
              },
              {
                prompt: "A binary tree in which every level except possibly the last is completely filled, and all nodes in the last level are as far left as possible, is called:",
                options: ["Skewed tree", "Complete binary tree", "Strict binary tree", "AVL tree"],
                correctIndex: 1,
                explanation: "That is the exact definition of a complete binary tree (used in binary heaps).",
              },
              {
                prompt: "If a full binary tree (every internal node has 2 children) has 12 leaves, how many internal nodes does it have?",
                options: ["10", "11", "12", "13"],
                correctIndex: 1,
                explanation: "In a full binary tree, internal nodes = leaves - 1 = 12 - 1 = 11.",
              },
            ],
          },
          {
            title: "Binary Tree Traversals",
            slug: "binary-tree-traversals",
            summary: "Preorder, Inorder, Postorder DFS and Level-order BFS traversals.",
            examImportance: "HIGH",
            keyTerms: ["Preorder (NLR)", "Inorder (LNR)", "Postorder (LRN)", "Level-order"],
            quizTitle: "Binary Tree Traversals Quiz",
            lesson: {
              title: "Binary Tree Traversal Algorithms",
              estimatedMinutes: 12,
              contentMarkdown: `## Visiting Every Node Systematically

Unlike arrays, trees have no single linear order. We traverse them in two families: **Depth-First Search (DFS)** using recursion or a stack, and **Breadth-First Search (BFS)** using a queue.

### Depth-First Traversals (Time $O(n)$, Space $O(h)$)
1. **Preorder (Node, Left, Right):** Process the root before its subtrees. Used to copy/serialise a tree.
2. **Inorder (Left, Node, Right):** Visit left subtree, process node, visit right subtree. On a **Binary Search Tree**, this yields keys in **sorted ascending order**!
3. **Postorder (Left, Right, Node):** Process children before the parent. Essential for deleting/freeing a tree or evaluating expression trees.

\`\`\`mermaid
flowchart TD
  A["A"] --> B["B"]
  A --> C["C"]
  B --> D["D"]
  B --> E["E"]
\`\`\`

For the tree above:
- **Preorder:** \`A, B, D, E, C\`
- **Inorder:** \`D, B, E, A, C\`
- **Postorder:** \`D, E, B, C, A\`
- **Level-order (BFS):** \`A, B, C, D, E\`

> **Exam Tip:** Inorder + Preorder (or Inorder + Postorder) uniquely reconstructs a binary tree, whereas Preorder + Postorder alone does not!`,
              resources: [
                {
                  provider: "MIT OCW",
                  title: "MIT OCW — Binary Trees & Traversals",
                  url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/",
                },
              ],
            },
            questions: [
              {
                prompt: "Which traversal of a Binary Search Tree prints its elements in non-decreasing sorted order?",
                options: ["Preorder", "Inorder", "Postorder", "Level-order"],
                correctIndex: 1,
                explanation: "Inorder visits Left (< root), then Root, then Right (> root), producing sorted output.",
              },
              {
                prompt: "Which pair of traversals is sufficient to uniquely reconstruct any binary tree with distinct keys?",
                options: [
                  "Preorder and Postorder",
                  "Preorder and Inorder",
                  "Level-order and Preorder only",
                  "Preorder alone",
                ],
                correctIndex: 1,
                explanation: "Preorder identifies the root, and Inorder splits left vs right subtrees around that root.",
              },
              {
                prompt: "Which traversal order is safest when freeing all nodes of a tree in C/C++?",
                options: ["Preorder", "Inorder", "Postorder", "Reverse preorder"],
                correctIndex: 2,
                explanation: "Postorder frees left and right children before freeing the parent node.",
              },
              {
                prompt: "What is the worst-case auxiliary space complexity of recursive Inorder traversal on a skewed tree of n nodes?",
                options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
                correctIndex: 2,
                explanation: "A skewed tree has height h = n - 1, so the recursion call stack reaches depth O(n).",
              },
            ],
          },
          {
            title: "Binary Search Trees (BST)",
            slug: "binary-search-trees",
            summary: "BST invariant, search, insertion, deletion cases, and worst-case skew.",
            examImportance: "HIGH",
            keyTerms: ["BST invariant", "Inorder successor", "Deletion cases", "Skewed BST"],
            quizTitle: "Binary Search Trees Quiz",
            lesson: {
              title: "Binary Search Trees: Search, Insert, and Delete",
              estimatedMinutes: 13,
              contentMarkdown: `## The BST Invariant

A **Binary Search Tree (BST)** is a binary tree where for every node $x$:
- Every key in \`x.left\` is **strictly less** than \`x.key\`.
- Every key in \`x.right\` is **greater** than \`x.key\`.

## Search and Insertion — $O(h)$

Starting at the root, compare target $k$ with \`node.key\`:
- If $k < \\text{node.key}$, descend left; if $k > \\text{node.key}$, descend right.
- Insertion attaches $k$ at the first null child reached along this path.

## Deleting a Node: Three Cases

\`\`\`mermaid
flowchart TD
  D["Delete node x"] --> C1{"0 children (Leaf)?"}
  C1 -->|Yes| A1["Simply remove x"]
  C1 -->|No| C2{"1 child?"}
  C2 -->|Yes| A2["Replace x with its single child"]
  C2 -->|No| A3["2 children: copy inorder successor (min of right subtree) into x, then delete successor"]
\`\`\`

## Time Complexity: Average vs Worst Case

- **Balanced BST:** $h = O(\\log n)$, so search, insert, and delete take $O(\\log n)$.
- **Degenerate (Skewed) BST:** Inserting already-sorted keys \`1, 2, 3, ..., n\` creates a chain of height $n - 1$, degrading operations to $O(n)$. Self-balancing trees (AVL, Red-Black) prevent this skew.`,
              resources: [
                {
                  provider: "MIT OCW",
                  title: "MIT OCW — Binary Search Trees",
                  url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/",
                },
              ],
            },
            questions: [
              {
                prompt: "When deleting a node with TWO children from a BST, which node can safely replace its value?",
                options: [
                  "Any leaf node",
                  "Its inorder successor (minimum of right subtree) or inorder predecessor",
                  "The root of the entire tree",
                  "Its left child directly without adjustment",
                ],
                correctIndex: 1,
                explanation: "The inorder successor (or predecessor) preserves the BST invariant for both subtrees.",
              },
              {
                prompt: "What is the worst-case time complexity of searching for a key in an unbalanced BST with n nodes?",
                options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
                correctIndex: 2,
                explanation: "When keys are inserted in sorted order, the BST becomes a linked list of height O(n).",
              },
              {
                prompt: "Where does the minimum element in any non-empty BST reside?",
                options: ["At the root", "At the leftmost node", "At the rightmost node", "At any leaf"],
                correctIndex: 1,
                explanation: "Smaller values always go left, so following left pointers until null reaches the minimum.",
              },
              {
                prompt: "Insert keys 10, 5, 15, 3, 7 into an initially empty BST. What is the preorder traversal?",
                options: ["3, 5, 7, 10, 15", "10, 5, 3, 7, 15", "3, 7, 5, 15, 10", "10, 15, 5, 7, 3"],
                correctIndex: 1,
                explanation: "Root 10 -> left subtree (5, left 3, right 7) -> right subtree (15): 10, 5, 3, 7, 15.",
              },
            ],
          },
        ],
      },
      {
        title: "Sorting Algorithms",
        summary: "Divide-and-conquer sorting: Merge Sort and Quick Sort.",
        topics: [
          {
            title: "Merge Sort & Quick Sort",
            slug: "merge-sort-quick-sort",
            summary: "Recurrence relations, stability, space trade-offs, and pivot selection.",
            examImportance: "HIGH",
            keyTerms: ["Divide and conquer", "Stability", "In-place sorting", "Partitioning"],
            quizTitle: "Merge Sort & Quick Sort Quiz",
            lesson: {
              title: "Merge Sort and Quick Sort Compared",
              estimatedMinutes: 12,
              contentMarkdown: `## Divide-and-Conquer Sorting

Both Merge Sort and Quick Sort divide an array of size $n$ recursively, yet they make opposite engineering trade-offs.

### Merge Sort
1. Split the array into two halves.
2. Recursively sort both halves.
3. Merge the two sorted halves in $O(n)$ time.

Recurrence: $T(n) = 2T(n/2) + \\Theta(n) \\implies \\Theta(n \\log n)$ in **best, average, and worst** cases.
- **Stable?** Yes (equal elements keep original relative order).
- **Space:** Requires $O(n)$ auxiliary array space.

### Quick Sort
1. Choose a **pivot** element and partition the array so smaller keys lie left and larger keys lie right.
2. Recursively sort left and right partitions.
- **Average case:** $O(n \\log n)$, in-place ($O(\\log n)$ stack space), excellent cache locality.
- **Worst case:** $O(n^2)$ if the pivot consistently picks the smallest or largest element (e.g., sorted input with first-element pivot). Randomised pivots avoid this in practice.
- **Stable?** Standard in-place Quick Sort is **not** stable.`,
              resources: [
                {
                  provider: "NPTEL",
                  title: "NPTEL — Design and Analysis of Algorithms",
                  url: "https://nptel.ac.in/courses",
                },
              ],
            },
            questions: [
              {
                prompt: "What is the worst-case time complexity of Merge Sort on an array of n elements?",
                options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"],
                correctIndex: 1,
                explanation: "Merge Sort always splits the array evenly, guaranteeing O(n log n) in all cases.",
              },
              {
                prompt: "Which sorting algorithm is stable by default?",
                options: ["Standard in-place Quick Sort", "Heap Sort", "Merge Sort", "Selection Sort"],
                correctIndex: 2,
                explanation: "Merge Sort preserves relative order when picking from the left subarray on ties.",
              },
              {
                prompt: "When does deterministic Quick Sort (always picking the last element as pivot) hit O(n²) time?",
                options: [
                  "Random input",
                  "Already sorted or reverse-sorted input",
                  "When all elements are distinct",
                  "When n is a power of 2",
                ],
                correctIndex: 1,
                explanation: "Each partition has size n-1 and 0, giving T(n) = T(n-1) + O(n) = O(n²).",
              },
              {
                prompt: "What auxiliary space does standard array Merge Sort require?",
                options: ["O(1)", "O(log n)", "O(n)", "O(n²)"],
                correctIndex: 2,
                explanation: "Merging two subarrays requires temporary storage proportional to n.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "database-management-systems-year-2-3",
    title: "Database Management Systems (Year 2–3)",
    subtitle: "ER modelling, functional dependencies, normalisation, and ACID transactions",
    description:
      "Design clean relational schemas using ER diagrams and Normal Forms (1NF–BCNF), then master transaction ACID properties, serialisability, locking, and crash recovery.",
    level: "COLLEGE",
    levelLabel: "B.Tech / B.Sc · Year 2–3",
    yearMin: 2,
    yearMax: 3,
    categorySlug: "computer-science",
    difficulty: "INTERMEDIATE",
    learningObjectives: [
      "Translate Entity-Relationship diagrams into normalised relational tables",
      "Eliminate update anomalies using 1NF, 2NF, 3NF, and BCNF",
      "Explain ACID guarantees, conflict serialisability, and Two-Phase Locking",
    ],
    prerequisites: ["Discrete mathematics (sets and relations)"],
    estimatedHours: 9,
    tags: ["dbms", "databases", "sql", "normalisation", "transactions", "acid"],
    coverHue: 36,
    modules: [
      {
        title: "ER Modelling",
        summary: "Entities, relationships, cardinality constraints, and relational mapping.",
        topics: [
          {
            title: "ER Diagrams & Relational Mapping",
            slug: "er-diagrams-relational-mapping",
            summary: "Entities, weak entities, cardinality ratios, and mapping to SQL tables.",
            examImportance: "MEDIUM",
            keyTerms: ["Entity", "Cardinality", "Weak entity", "Foreign key"],
            quizTitle: "ER Modelling Quiz",
            lesson: {
              title: "Entity-Relationship Modelling and Table Mapping",
              estimatedMinutes: 11,
              contentMarkdown: `## From Conceptual Model to Relational Tables

An **Entity-Relationship (ER) diagram** models the real-world structure of data before writing \`CREATE TABLE\` statements.

- **Entity Set:** A collection of distinguishable objects (e.g., \`Student\`, \`Course\`), mapped to a table.
- **Attributes:** Properties of an entity (simple, composite, multivalued, or derived).
- **Primary Key:** Minimal attribute(s) uniquely identifying each entity.
- **Weak Entity:** Lacks a primary key of its own and depends on an identifying owner entity (e.g., \`Lesson\` depending on \`Topic\`).

## Cardinality & Mapping Rules

| Relationship | Relational Mapping |
| --- | --- |
| **1 : 1** | Place foreign key on either side (prefer total participation side). |
| **1 : N** | Place primary key of the **1-side** as a foreign key in the **N-side** table. |
| **M : N** | Create a separate **junction table** holding foreign keys to both entities. |`,
              resources: [
                {
                  provider: "NPTEL",
                  title: "NPTEL — Database Management Systems",
                  url: "https://nptel.ac.in/courses",
                },
              ],
            },
            questions: [
              {
                prompt: "How is a many-to-many (M:N) relationship between Student and Course mapped into relational tables?",
                options: [
                  "Add CourseId column inside Student",
                  "Add StudentId array inside Course",
                  "Create a third junction table containing both primary keys as foreign keys",
                  "Merge Student and Course into one table",
                ],
                correctIndex: 2,
                explanation: "M:N relationships require an associative/junction table (such as Enrollment) to remain normalised.",
              },
              {
                prompt: "In a 1:N relationship between Department (1) and Instructor (N), where should the foreign key go?",
                options: ["In Department", "In Instructor", "In a mandatory third table", "Nowhere"],
                correctIndex: 1,
                explanation: "Each instructor belongs to one department, so Instructor stores dept_id.",
              },
              {
                prompt: "What defines a weak entity set?",
                options: [
                  "An entity with zero attributes",
                  "An entity whose existence and key depend on an owner entity",
                  "An entity with more than 5 foreign keys",
                  "A temporary view",
                ],
                correctIndex: 1,
                explanation: "A weak entity uses a partial key combined with its owner's primary key.",
              },
              {
                prompt: "How should a multivalued attribute (such as multiple phone numbers for an employee) be represented in 1NF?",
                options: [
                  "Comma-separated text",
                  "Separate table referencing the employee's primary key",
                  "Ignore extra values",
                  "Store as derived attribute",
                ],
                correctIndex: 1,
                explanation: "1NF requires atomic values, so multivalued attributes move to a separate relation.",
              },
            ],
          },
        ],
      },
      {
        title: "Normalisation",
        summary: "Functional dependencies, anomalies, 1NF, 2NF, 3NF, and BCNF.",
        topics: [
          {
            title: "Normal Forms: 1NF to BCNF",
            slug: "normal-forms-1nf-to-bcnf",
            summary: "Eliminating partial and transitive dependencies cleanly.",
            examImportance: "HIGH",
            keyTerms: ["Functional dependency", "Partial dependency", "Transitive dependency", "BCNF"],
            quizTitle: "Normalisation Quiz",
            lesson: {
              title: "Functional Dependencies and Normal Forms",
              estimatedMinutes: 13,
              contentMarkdown: `## Why Normalise?

Unnormalised tables suffer from **insertion, deletion, and update anomalies** because unrelated facts are stored together. **Normalisation** decomposes tables using **Functional Dependencies** ($X \\rightarrow Y$, meaning $X$ uniquely determines $Y$).

## Ladder of Normal Forms

1. **1NF (First Normal Form):** Every column holds atomic (single, indivisible) values; no repeating groups.
2. **2NF:** In 1NF, and **no partial dependency** exists (no non-prime attribute depends on a proper subset of a composite candidate key).
3. **3NF:** In 2NF, and **no transitive dependency** of non-prime attributes on a candidate key. Equivalently, for every non-trivial $X \\rightarrow A$, either $X$ is a superkey or $A$ is a prime attribute.
4. **BCNF (Boyce–Codd Normal Form):** Strictly stronger than 3NF—for every non-trivial $X \\rightarrow A$, $X$ **must** be a superkey.

\`\`\`mermaid
flowchart LR
  U["Unnormalised"] -->|"Atomic values"| N1["1NF"]
  N1 -->|"No partial dependency"| N2["2NF"]
  N2 -->|"No transitive dependency"| N3["3NF"]
  N3 -->|"Every determinant is superkey"| B["BCNF"]
\`\`\`

> **Key Distinction:** Every table in BCNF is automatically in 3NF, but a 3NF table can violate BCNF if a non-superkey determines a prime attribute.`,
              resources: [
                {
                  provider: "NPTEL",
                  title: "NPTEL — Normalization & Functional Dependencies",
                  url: "https://nptel.ac.in/courses",
                },
              ],
            },
            questions: [
              {
                prompt: "A table is in 2NF if it is in 1NF and contains no:",
                options: [
                  "Foreign keys",
                  "Partial dependencies of non-prime attributes on a candidate key",
                  "Null values",
                  "Composite keys",
                ],
                correctIndex: 1,
                explanation: "2NF eliminates partial dependencies where a non-prime attribute depends on only part of a composite key.",
              },
              {
                prompt: "Which normal form requires that for every non-trivial functional dependency X → Y, X must be a superkey?",
                options: ["1NF", "2NF", "3NF", "BCNF"],
                correctIndex: 3,
                explanation: "BCNF enforces that every determinant of a non-trivial FD is a superkey.",
              },
              {
                prompt: "If StudentID → DeptID and DeptID → DeptBuilding (where DeptID is not a key), what anomaly-causing dependency exists?",
                options: ["Partial dependency", "Transitive dependency", "Multivalued dependency", "Join dependency"],
                correctIndex: 1,
                explanation: "StudentID -> DeptID -> DeptBuilding is a transitive dependency violating 3NF.",
              },
              {
                prompt: "Which statement is always true?",
                options: [
                  "Every 3NF relation is in BCNF",
                  "Every BCNF relation is in 3NF",
                  "Every 2NF relation is in 3NF",
                  "Normalisation increases data redundancy",
                ],
                correctIndex: 1,
                explanation: "BCNF is strictly stronger than 3NF, so BCNF implies 3NF.",
              },
            ],
          },
        ],
      },
      {
        title: "Transaction Management",
        summary: "ACID properties, serialisability, locking, and crash recovery.",
        topics: [
          {
            title: "ACID Properties & Transaction States",
            slug: "acid-properties-transaction-states",
            summary: "Atomicity, Consistency, Isolation, Durability and transaction lifecycle.",
            examImportance: "HIGH",
            keyTerms: ["Atomicity", "Consistency", "Isolation", "Durability"],
            quizTitle: "ACID Properties Quiz",
            lesson: {
              title: "ACID Properties and Transaction Lifecycle",
              estimatedMinutes: 12,
              contentMarkdown: `## What is a Transaction?

A **transaction** is a single logical unit of work that accesses and updates database items (for instance, transferring ₹500 from Account A to Account B). Either all steps succeed, or none take effect.

## The Four ACID Guarantees

- **Atomicity ("All or Nothing"):** Managed by the **recovery manager** via undo/redo logs. A crash mid-transfer must never debit A without crediting B.
- **Consistency:** Executing a transaction alone takes the database from one valid state (satisfying all constraints) to another valid state.
- **Isolation:** Concurrent transactions must not interfere with one another's intermediate dirty states. Managed by the **concurrency control manager**.
- **Durability:** Once a transaction **commits**, its updates survive power loss or system crashes via write-ahead logging (WAL).

## Transaction State Diagram

\`\`\`mermaid
stateDiagram-v2
  [*] --> Active
  Active --> PartiallyCommitted: Final statement executed
  Active --> Failed: Error or abort
  PartiallyCommitted --> Committed: Logs flushed to disk
  PartiallyCommitted --> Failed: Flush failure
  Failed --> Aborted: Rolled back
\`\`\``,
              resources: [
                {
                  provider: "NPTEL",
                  title: "NPTEL — Transaction Management",
                  url: "https://nptel.ac.in/courses",
                },
              ],
            },
            questions: [
              {
                prompt: "Which ACID property guarantees that committed changes survive a subsequent power outage?",
                options: ["Atomicity", "Consistency", "Isolation", "Durability"],
                correctIndex: 3,
                explanation: "Durability ensures committed data persists across crashes.",
              },
              {
                prompt: "Which DBMS subsystem is primarily responsible for enforcing Isolation?",
                options: ["Query optimiser", "Concurrency control manager", "Buffer pool only", "DDL compiler"],
                correctIndex: 1,
                explanation: "Concurrency control (locking, MVCC, timestamps) ensures Isolation.",
              },
              {
                prompt: "A transaction enters the 'Partially Committed' state when:",
                options: [
                  "It begins execution",
                  "Its final statement has executed, before changes are made durable",
                  "It is rolled back",
                  "It acquires its first lock",
                ],
                correctIndex: 1,
                explanation: "At that moment logs are flushed to durable storage before entering Committed.",
              },
              {
                prompt: "If a transaction aborts mid-way, restoring the database to its prior state enforces:",
                options: ["Atomicity", "Isolation", "Serialisability", "2NF"],
                correctIndex: 0,
                explanation: "Atomicity guarantees all-or-nothing execution via rollback.",
              },
            ],
          },
          {
            title: "Concurrency Control & Serialisability",
            slug: "concurrency-control-serialisability",
            summary: "Conflict serialisability, precedence graphs, and Two-Phase Locking (2PL).",
            examImportance: "HIGH",
            keyTerms: ["Conflict serialisable", "Precedence graph", "Two-Phase Locking", "Deadlock"],
            quizTitle: "Concurrency & 2PL Quiz",
            lesson: {
              title: "Conflict Serialisability and Two-Phase Locking",
              estimatedMinutes: 13,
              contentMarkdown: `## Why Concurrency Needs Control

Running transactions interleaved boosts CPU and disk utilisation, but careless interleaving causes **lost updates**, **dirty reads** (reading uncommitted data), and **non-repeatable reads**.

## Conflict Serialisability

Two operations in different transactions **conflict** if they access the same data item $Q$ and at least one is a \`Write(Q)\`:
- \`Read-Write\`, \`Write-Read\`, or \`Write-Write\`.

A schedule is **conflict serialisable** if swapping non-conflicting operations transforms it into a serial schedule. To test this quickly in exams, draw the **Precedence (Serialisability) Graph**:
- Add an edge $T_i \\rightarrow T_j$ whenever an operation in $T_i$ conflicts with and precedes an operation in $T_j$.
- **Rule:** The schedule is conflict serialisable **if and only if** the precedence graph has **no cycles**.

## Two-Phase Locking (2PL)

Under **2PL**, every transaction follows two phases:
1. **Growing Phase:** May acquire shared (\`S\`) or exclusive (\`X\`) locks, cannot release any lock.
2. **Shrinking Phase:** May release locks, cannot acquire any new lock.

**Strict 2PL** holds all exclusive locks until \`COMMIT\` or \`ABORT\`, preventing cascading aborts—though deadlocks remain possible and require detection or timeout.`,
              resources: [
                {
                  provider: "NPTEL",
                  title: "NPTEL — Concurrency Control Protocols",
                  url: "https://nptel.ac.in/courses",
                },
              ],
            },
            questions: [
              {
                prompt: "Which pair of operations on the same data item Q from two different transactions does NOT conflict?",
                options: ["Read(Q) and Write(Q)", "Write(Q) and Read(Q)", "Write(Q) and Write(Q)", "Read(Q) and Read(Q)"],
                correctIndex: 3,
                explanation: "Two Read operations never interfere with each other and can be reordered freely.",
              },
              {
                prompt: "A schedule is conflict serialisable if and only if its precedence graph:",
                options: [
                  "Is a complete graph",
                  "Is acyclic (contains no cycles)",
                  "Has at least one self-loop",
                  "Is disconnected",
                ],
                correctIndex: 1,
                explanation: "A topological sort exists iff the precedence graph is acyclic.",
              },
              {
                prompt: "In Two-Phase Locking (2PL), once a transaction releases its first lock, it:",
                options: [
                  "Can still acquire shared locks",
                  "Cannot acquire any new locks",
                  "Must immediately abort",
                  "Upgrades all locks to exclusive",
                ],
                correctIndex: 1,
                explanation: "Releasing the first lock starts the shrinking phase, where no new locks may be acquired.",
              },
              {
                prompt: "Reading data written by another transaction that has not yet committed is called a:",
                options: ["Phantom read", "Dirty read", "Lost update", "Serializable read"],
                correctIndex: 1,
                explanation: "Reading uncommitted modifications is a dirty read; if the writer aborts, the reader used invalid data.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "engineering-mathematics-1-calculus-year-1",
    title: "Engineering Mathematics I: Calculus (Year 1)",
    subtitle: "Limits, continuity, derivatives, Mean Value Theorems, and definite integration",
    description:
      "First-year university calculus built for engineering students: epsilon-delta intuition, L'Hôpital's rule, Taylor series, Rolle's & Lagrange's theorems, and definite integrals.",
    level: "COLLEGE",
    levelLabel: "B.Tech / B.Sc · Year 1",
    yearMin: 1,
    yearMax: 1,
    categorySlug: "mathematics",
    difficulty: "BEGINNER",
    learningObjectives: [
      "Evaluate indeterminate limits using algebraic manipulation and L'Hôpital's rule",
      "Verify and apply Rolle's Theorem and Lagrange's Mean Value Theorem",
      "Compute definite integrals using substitution and the Fundamental Theorem of Calculus",
    ],
    prerequisites: ["High-school trigonometry and functions"],
    estimatedHours: 8,
    tags: ["calculus", "engineering mathematics", "limits", "derivatives", "integration", "year 1"],
    coverHue: 255,
    modules: [
      {
        title: "Limits, Continuity & Differentiation",
        summary: "Limits, L'Hôpital's Rule, and Mean Value Theorems.",
        topics: [
          {
            title: "Limits & L'Hôpital's Rule",
            slug: "limits-lhopitals-rule",
            summary: "Indeterminate forms 0/0 and ∞/∞ and standard trigonometric limits.",
            examImportance: "HIGH",
            keyTerms: ["Limit", "Continuity", "Indeterminate form", "L'Hôpital's Rule"],
            quizTitle: "Limits & Continuity Quiz",
            lesson: {
              title: "Limits, Continuity, and L'Hôpital's Rule",
              estimatedMinutes: 11,
              contentMarkdown: `## Continuity at a Point

A function $f(x)$ is **continuous** at $x = a$ if three conditions hold:
1. $f(a)$ is defined.
2. $\\lim_{x \\to a} f(x)$ exists (left-hand limit equals right-hand limit).
3. $\\lim_{x \\to a} f(x) = f(a)$.

## Evaluating $0/0$ and $\\infty/\\infty$ with L'Hôpital's Rule

When direct substitution produces an indeterminate form $\\frac{0}{0}$ or $\\frac{\\infty}{\\infty}$ and $f, g$ are differentiable near $a$ with $g'(x) \\neq 0$:

$$\\lim_{x \\to a} \\frac{f(x)}{g(x)} = \\lim_{x \\to a} \\frac{f'(x)}{g'(x)}$$

**Example:** Compute $\\lim_{x \\to 0} \\frac{\\sin x - x}{x^3}$.
- Form is $\\frac{0}{0}$. Apply L'Hôpital repeatedly:
  1st: $\\lim_{x \\to 0} \\frac{\\cos x - 1}{3x^2}$ (still $0/0$)
  2nd: $\\lim_{x \\to 0} \\frac{-\\sin x}{6x} = -\\frac{1}{6}$.

> **Caution:** Only apply L'Hôpital's rule when the form is genuinely $\\frac{0}{0}$ or $\\frac{\\infty}{\\infty}$!`,
              resources: [
                {
                  provider: "OpenStax",
                  title: "OpenStax Calculus Volume 1",
                  url: "https://openstax.org/subjects/math",
                },
                {
                  provider: "MIT OCW",
                  title: "MIT OCW — Single Variable Calculus",
                  url: "https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/",
                },
              ],
            },
            questions: [
              {
                prompt: "What is lim(x -> 0) (sin 5x) / x?",
                options: ["0", "1", "5", "1/5"],
                correctIndex: 2,
                explanation: "Using L'Hôpital (or standard limit sin(kx)/(kx) -> 1): 5 cos(0) / 1 = 5.",
              },
              {
                prompt: "For which form can L'Hôpital's Rule be applied directly without rewriting?",
                options: ["1/0", "0/0", "0 × ∞", "1^∞"],
                correctIndex: 1,
                explanation: "L'Hôpital applies directly only to 0/0 and ∞/∞; products or powers must be rewritten first.",
              },
              {
                prompt: "If f(x) = (x² - 9)/(x - 3) for x ≠ 3, what value of f(3) makes f continuous at x = 3?",
                options: ["0", "3", "6", "9"],
                correctIndex: 2,
                explanation: "lim(x->3) (x+3)(x-3)/(x-3) = 6, so setting f(3) = 6 removes the discontinuity.",
              },
              {
                prompt: "Evaluate lim(x -> ∞) (3x² + 5) / (2x² - x)",
                options: ["0", "3/2", "∞", "-5"],
                correctIndex: 1,
                explanation: "Dividing numerator and denominator by x² gives 3/2 as x -> ∞.",
              },
            ],
          },
          {
            title: "Rolle's & Lagrange's Mean Value Theorems",
            slug: "mean-value-theorems",
            summary: "Hypotheses and geometric meaning of Rolle's and Lagrange's MVT.",
            examImportance: "HIGH",
            keyTerms: ["Rolle's Theorem", "Lagrange's MVT", "Horizontal tangent", "Secant slope"],
            quizTitle: "Mean Value Theorems Quiz",
            lesson: {
              title: "Rolle's Theorem and Lagrange's Mean Value Theorem",
              estimatedMinutes: 11,
              contentMarkdown: `## Rolle's Theorem

Suppose $f$ is:
1. **Continuous** on the closed interval $[a, b]$,
2. **Differentiable** on the open interval $(a, b)$, and
3. $f(a) = f(b)$.

Then there exists at least one $c \\in (a, b)$ such that $f'(c) = 0$ (a horizontal tangent).

## Lagrange's Mean Value Theorem (MVT)

Drop the third requirement ($f(a) = f(b)$). Under continuity on $[a, b]$ and differentiability on $(a, b)$, there exists at least one $c \\in (a, b)$ where the tangent is parallel to the secant line joining $(a, f(a))$ and $(b, f(b))$:

$$f'(c) = \\frac{f(b) - f(a)}{b - a}$$

**Example:** For $f(x) = x^2$ on $[1, 3]$:
- $f'(c) = 2c = \\frac{9 - 1}{3 - 1} = 4 \\implies c = 2 \\in (1, 3)$.`,
              resources: [
                {
                  provider: "OpenStax",
                  title: "OpenStax Calculus — Mean Value Theorem",
                  url: "https://openstax.org/subjects/math",
                },
              ],
            },
            questions: [
              {
                prompt: "Which condition is required by Rolle's Theorem in addition to continuity on [a,b] and differentiability on (a,b)?",
                options: ["f'(a) = f'(b)", "f(a) = f(b)", "f(0) = 0", "f''(x) > 0"],
                correctIndex: 1,
                explanation: "Equal endpoint values guarantee a point with zero slope inside (a,b).",
              },
              {
                prompt: "Does Rolle's Theorem apply to f(x) = |x| on [-1, 1]?",
                options: [
                  "Yes, because f(-1) = f(1) = 1",
                  "No, because |x| is not differentiable at x = 0",
                  "No, because |x| is discontinuous at x = 0",
                  "Yes, with c = 0",
                ],
                correctIndex: 1,
                explanation: "|x| has a sharp corner at x = 0, failing differentiability on (-1, 1).",
              },
              {
                prompt: "Find c guaranteed by Lagrange's MVT for f(x) = x³ on [0, 2].",
                options: ["2/√3", "1", "4/3", "√2"],
                correctIndex: 0,
                explanation: "f'(c) = 3c² = (8 - 0)/(2 - 0) = 4 -> c² = 4/3 -> c = 2/√3 ∈ (0, 2).",
              },
              {
                prompt: "Geometrically, Lagrange's MVT says there is a point c where the tangent line is parallel to:",
                options: [
                  "The x-axis",
                  "The y-axis",
                  "The secant chord connecting (a, f(a)) and (b, f(b))",
                  "The normal at x = a",
                ],
                correctIndex: 2,
                explanation: "f'(c) equals the average rate of change (f(b) - f(a)) / (b - a).",
              },
            ],
          },
        ],
      },
      {
        title: "Integral Calculus",
        summary: "Fundamental Theorem of Calculus, substitution, and properties of definite integrals.",
        topics: [
          {
            title: "Definite Integrals & Properties",
            slug: "definite-integrals-properties",
            summary: "Fundamental theorem, u-substitution, and symmetry shortcuts.",
            examImportance: "HIGH",
            keyTerms: ["Antiderivative", "Fundamental Theorem", "u-substitution", "Even & odd functions"],
            quizTitle: "Definite Integrals Quiz",
            lesson: {
              title: "Definite Integrals and Symmetry Shortcuts",
              estimatedMinutes: 12,
              contentMarkdown: `## Fundamental Theorem of Calculus

If $F(x)$ is an antiderivative of a continuous function $f(x)$ on $[a, b]$, then:

$$\\int_a^b f(x)\\,dx = F(b) - F(a)$$

## Symmetry Properties for Symmetric Limits $[-a, a]$

Checking parity saves massive calculation time in engineering exams:
- If $f$ is **even** ($f(-x) = f(x)$):
  $$\\int_{-a}^{a} f(x)\\,dx = 2 \\int_{0}^{a} f(x)\\,dx$$
- If $f$ is **odd** ($f(-x) = -f(x)$):
  $$\\int_{-a}^{a} f(x)\\,dx = 0$$

**Example:** $\\int_{-\\pi}^{\\pi} x^3 \\cos x\\,dx = 0$ immediately, because $x^3 \\cos x$ is an odd function!

## King's Property

$$\\int_a^b f(x)\\,dx = \\int_a^b f(a + b - x)\\,dx$$

This property effortlessly solves integrals such as $\\int_0^{\\pi/2} \\frac{\\sin x}{\\sin x + \\cos x}\\,dx = \\frac{\\pi}{4}$.`,
              resources: [
                {
                  provider: "MIT OCW",
                  title: "MIT OCW — Definite Integrals",
                  url: "https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/",
                },
                {
                  provider: "OpenStax",
                  title: "OpenStax Calculus — Integration",
                  url: "https://openstax.org/subjects/math",
                },
              ],
            },
            questions: [
              {
                prompt: "Evaluate ∫[-2 to 2] (x⁵ + 3x) dx:",
                options: ["0", "16", "32", "8"],
                correctIndex: 0,
                explanation: "Both x⁵ and 3x are odd functions, so the integral over [-2, 2] is 0.",
              },
              {
                prompt: "Evaluate ∫[0 to 1] 2x · e^(x²) dx:",
                options: ["e", "e - 1", "2e", "e + 1"],
                correctIndex: 1,
                explanation: "Let u = x², du = 2x dx. Integral from 0 to 1 of e^u du = e^1 - e^0 = e - 1.",
              },
              {
                prompt: "By symmetry, ∫[-1 to 1] x² dx equals:",
                options: ["0", "1/3", "2/3", "2"],
                correctIndex: 2,
                explanation: "x² is even: 2 ∫[0 to 1] x² dx = 2(1/3) = 2/3.",
              },
              {
                prompt: "What is ∫[0 to π/2] (sin x)/(sin x + cos x) dx?",
                options: ["π/2", "π/4", "1", "0"],
                correctIndex: 1,
                explanation: "Using King's property I = ∫ cos x/(cos x + sin x) dx, adding 2I = ∫ 1 dx = π/2 -> I = π/4.",
              },
            ],
          },
        ],
      },
    ],
  },
];
