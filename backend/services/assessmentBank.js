const ASSESSMENT_MODULES = {
  aptitude: {
    title: 'Quantitative & Analytical Aptitude Test',
    category: 'aptitude',
    description: 'Percentages, time & work, ratios, probability, and numerical reasoning.',
    questions: [
      {
        id: 'apt-1',
        prompt: 'A student completes a project in 12 days and a teammate completes it in 18 days. Working together, how many days will they take?',
        options: ['6.5 days', '7.2 days', '8.0 days', '9.5 days'],
        correctOption: 1
      },
      {
        id: 'apt-2',
        prompt: 'If the price of a laptop increases by 20% and then decreases by 20%, what is the net percentage change?',
        options: ['0% change', '2% decrease', '4% decrease', '4% increase'],
        correctOption: 2
      },
      {
        id: 'apt-3',
        prompt: 'What is the probability of getting a sum of 7 when two fair six-sided dice are rolled simultaneously?',
        options: ['1/6', '1/12', '5/36', '7/36'],
        correctOption: 0
      },
      {
        id: 'apt-4',
        prompt: 'A train 150 m long passes a pole in 15 seconds. What is its speed in km/h?',
        options: ['30 km/h', '36 km/h', '40 km/h', '45 km/h'],
        correctOption: 1
      },
      {
        id: 'apt-5',
        prompt: 'The ratio of two numbers is 3:5 and their sum is 96. What is the larger number?',
        options: ['36', '48', '60', '64'],
        correctOption: 2
      }
    ]
  },
  technical: {
    title: 'CS & Full-Stack Technical Assessment',
    category: 'technical',
    description: 'Data structures, databases, HTTP/REST fundamentals, and complexity analysis.',
    questions: [
      {
        id: 'tech-1',
        prompt: 'What is the average-case time complexity of searching for a key in a balanced Binary Search Tree (BST)?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctOption: 1
      },
      {
        id: 'tech-2',
        prompt: 'Which HTTP status code indicates a request succeeded and created a new resource on the server?',
        options: ['200 OK', '201 Created', '204 No Content', '302 Found'],
        correctOption: 1
      },
      {
        id: 'tech-3',
        prompt: 'In MongoDB, what is the purpose of a compound unique index on { studentId: 1, jobId: 1 }?',
        options: [
          'Encrypts student passwords',
          'Prevents duplicate applications by the same student for the same job',
          'Compresses PDF resume files',
          'Automatically schedules interviews'
        ],
        correctOption: 1
      },
      {
        id: 'tech-4',
        prompt: 'Which data structure follows Last-In, First-Out (LIFO) ordering?',
        options: ['Queue', 'Stack', 'Min-Heap', 'Hash Table'],
        correctOption: 1
      },
      {
        id: 'tech-5',
        prompt: 'Why are JWT refresh tokens typically stored in HTTP-only cookies rather than localStorage?',
        options: [
          'HTTP-only cookies have larger storage limits',
          'HTTP-only cookies cannot be read by client-side JavaScript, mitigating XSS token theft',
          'localStorage does not support HTTPS',
          'Cookies automatically hash passwords'
        ],
        correctOption: 1
      }
    ]
  },
  coding: {
    title: 'Algorithmic & Problem-Solving Readiness',
    category: 'coding',
    description: 'Recursion, dynamic programming, graph traversal, and concurrency concepts.',
    questions: [
      {
        id: 'cod-1',
        prompt: 'Which graph traversal algorithm guarantees the shortest path in an unweighted graph?',
        options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Topological Sort', 'Kruskal’s Algorithm'],
        correctOption: 1
      },
      {
        id: 'cod-2',
        prompt: 'What is the space complexity of recursive DFS on a balanced binary tree of n nodes?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
        correctOption: 1
      },
      {
        id: 'cod-3',
        prompt: 'Which technique avoids recomputing overlapping subproblems by storing intermediate results?',
        options: ['Backtracking', 'Memoization / Dynamic Programming', 'Greedy Selection', 'Two Pointers'],
        correctOption: 1
      },
      {
        id: 'cod-4',
        prompt: 'What is the worst-case time complexity of QuickSort when the pivot is always the smallest element?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
        correctOption: 2
      },
      {
        id: 'cod-5',
        prompt: 'Which sorting algorithm is stable and guarantees O(n log n) time in the worst case?',
        options: ['Merge Sort', 'Heap Sort', 'Quick Sort', 'Selection Sort'],
        correctOption: 0
      }
    ]
  }
};

export default ASSESSMENT_MODULES;

