import { useEffect, useState } from "react";
import "./Home.css";

const INITIAL_ARRAY = [3, 7, 9, 2, 5, 4];

function createBubbleSteps(input) {
  const arr = [...input];
  const steps = [
    {
      values: [...arr],
      active: [],
      message: "Start with the unsorted array.",
    },
  ];

  for (let i = 0; i < arr.length - 1; i++) {
    let swapped = false;

    for (let j = 0; j < arr.length - i - 1; j++) {
      steps.push({
        values: [...arr],
        active: [j, j + 1],
        message: `Comparing adjacent values ${arr[j]} and ${arr[j + 1]}.`,
      });

      if (arr[j] > arr[j + 1]) {
        const left = arr[j];
        const right = arr[j + 1];

        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        swapped = true;

        steps.push({
          values: [...arr],
          active: [j, j + 1],
          message: `${left} > ${right}. Swap both values.`,
        });
      } else {
        steps.push({
          values: [...arr],
          active: [j, j + 1],
          message: `${arr[j]} ≤ ${arr[j + 1]}. No swap is needed.`,
        });
      }
    }

    if (!swapped) break;
  }

  steps.push({
    values: [...arr],
    active: [],
    message: "Sorting complete. The array is now in ascending order.",
  });

  return steps;
}

const DEMO_STEPS = createBubbleSteps(INITIAL_ARRAY);

const FEATURED_TOPICS = [
  {
    slug: "bubble-sort",
    symbol: "▥",
    category: "SORTING",
    title: "Bubble sort",
    description: "Watch neighbors swap into order.",
    difficulty: "Beginner",
  },
  {
    slug: "singly-linked-list",
    symbol: "→",
    category: "DATA STRUCTURES",
    title: "Linked lists",
    description: "Follow pointers from node to node.",
    difficulty: "Beginner",
  },
  {
    slug: "bfs",
    symbol: "○—○",
    category: "GRAPHS",
    title: "Graph traversal",
    description: "Explore nodes and edges step by step.",
    difficulty: "Intermediate",
  },
];

// const FEATURED_TOPICS = [
//   {
//     symbol: "▥",
//     category: "SORTING",
//     title: "Bubble sort",
//     description: "Watch neighbors swap into order.",
//     difficulty: "Beginner",
//   },
//   {
//     symbol: "→",
//     category: "DATA STRUCTURES",
//     title: "Linked lists",
//     description: "Follow pointers from node to node.",
//     difficulty: "Beginner",
//   },
//   {
//     symbol: "○—○",
//     category: "GRAPHS",
//     title: "Graph traversal",
//     description: "Explore nodes and edges step by step.",
//     difficulty: "Intermediate",
//   },
// ];

const WORKFLOW = [
  {
    title: "Pick a topic",
    description: "Choose a data structure or algorithm and load a sample.",
  },
  {
    title: "Step through",
    description: "Play the run or move one instruction at a time.",
  },
  {
    title: "See what changes",
    description: "Connect the highlighted line to the values on screen.",
  },
];

const TOPIC_GROUPS = [
  {
    name: "Arrays & search",
    topics: ["Array", "Linear search", "Binary search"],
  },
  {
    name: "Sorting",
    topics: [
      "Bubble sort",
      "Selection sort",
      "Insertion sort",
      "Merge sort",
      "Quick sort",
    ],
  },
  {
    name: "Linear structures",
    topics: [
      "Singly linked list",
      "Doubly linked list",
      "Circular linked list",
      "Stack",
      "Queue",
      "Circular queue",
      "Deque",
    ],
  },
  {
    name: "Trees & heaps",
    topics: ["Binary tree", "Binary search tree", "AVL tree", "Heap", "Trie"],
  },
  {
    name: "Graphs",
    topics: ["BFS", "DFS", "Dijkstra"],
  },
  {
    name: "Techniques",
    topics: ["Hash table", "Recursion", "Dynamic programming"],
  },
];

function topicSlug(name) {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

function Logo() {
  return (
    <a className="fig-brand" href="#/">
      <span className="fig-logo" aria-hidden="true">
        &gt;_
      </span>
      <span>Dryrun 3D</span>
    </a>
  );
}

function Header() {
  return (
    <header className="fig-header">
      <div className="fig-container fig-header-inner">
        <Logo />

        <nav className="fig-navigation" aria-label="Main navigation">
          <a href="#/topics">Topics</a>
          <a href="#/how-it-works">How it works</a>
        </nav>

        <a className="fig-button fig-button-primary" href="#/visualizer">
          Try the visualizer ↗
        </a>
      </div>
    </header>
  );
}

function SortingDemo() {
  const [step, setStep] = useState(3);
  const [playing, setPlaying] = useState(false);

  const current = DEMO_STEPS[step];
  const completed = step === DEMO_STEPS.length - 1;

  useEffect(() => {
    if (!playing) return;

    const timer = setTimeout(() => {
      if (completed) {
        setPlaying(false);
      } else {
        setStep((previous) => previous + 1);
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [playing, completed, step]);

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }

    if (completed) setStep(0);

    setPlaying(true);
  }

  return (
    <div className="fig-demo">
      <div className="fig-demo-header">
        <span>↳ bubble_sort.py</span>
        <span className="fig-demo-label">SAMPLE RUN</span>
      </div>

      <div className="fig-demo-stage">
        <div className="fig-stage-header">
          <span>ARRAY VIEW</span>
          <span>
            STEP {String(step + 1).padStart(2, "0")} / {DEMO_STEPS.length}
          </span>
        </div>

        <div className="fig-bars">
          {current.values.map((value, index) => (
            <div className="fig-bar-column" key={index}>
              <span className="fig-bar-value">{value}</span>

              <div
                className={`fig-bar ${
                  current.active.includes(index) ? "fig-bar-active" : ""
                }`}
                style={{ height: `${value * 18}px` }}
              />

              <span className="fig-bar-index">
                {String(index).padStart(2, "0")}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="fig-demo-footer">
        <p aria-live="polite">{current.message}</p>

        <button
          className="fig-button fig-button-primary"
          onClick={togglePlayback}
        >
          {playing ? "Ⅱ Pause" : completed ? "↻ Replay" : "▶ Run demo"}
        </button>
      </div>
    </div>
  );
}

function TopicsLibrary() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All topics");

  const groups = TOPIC_GROUPS.filter(
    (group) => category === "All topics" || group.name === category,
  )
    .map((group) => ({
      ...group,
      topics: group.topics.filter((topic) =>
        topic.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    }))
    .filter((group) => group.topics.length > 0);

  const count = groups.reduce((total, group) => total + group.topics.length, 0);

  return (
    <main className="fig-library fig-container">
      <p className="fig-eyebrow">LIBRARY / ALL TOPICS</p>

      <h1>Explore topics</h1>

      <p className="fig-description">
        Pick a topic to see what the code does, one step at a time.
      </p>

      <input
        className="fig-search"
        type="search"
        aria-label="Search topics"
        placeholder="Search topics..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <div className="fig-filters">
        {["All topics", ...TOPIC_GROUPS.map((group) => group.name)].map(
          (name) => (
            <button
              key={name}
              className={`fig-button ${
                category === name ? "fig-button-primary" : ""
              }`}
              onClick={() => setCategory(name)}
              aria-pressed={category === name}
            >
              {name}
            </button>
          ),
        )}
      </div>

      <p className="fig-topic-count">{count} TOPICS</p>

      {groups.map((group) => (
        <section className="fig-library-group" key={group.name}>
          <h2>{group.name}</h2>

          <div className="fig-card-grid">
            {group.topics.map((topic) => (
              <a
                className="fig-topic-card fig-clickable-card"
                key={topic}
                href={`#/topics/${topicSlug(topic)}`}
              >
                <p className="fig-eyebrow">{group.name}</p>

                <div className="fig-topic-title-row">
                  <h3>{topic}</h3>
                  <span aria-hidden="true">↗</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      ))}

      {count === 0 && (
        <p className="fig-description">No matching topics found.</p>
      )}
    </main>
  );
}

function LandingPage() {
  return (
    <main>
      <section className="fig-container fig-hero">
        <div className="fig-hero-copy">
          <p className="fig-eyebrow">
            <span className="fig-accent-dot" />
            THE ALGORITHM PLAYGROUND
          </p>

          <h1>
            Watch your
            <br />
            code run
          </h1>

          <p className="fig-description">
            See data structures and algorithms in motion. Run a sample, step
            through the code, and see exactly what changes.
          </p>

          <div className="fig-actions">
            <a className="fig-button fig-button-primary" href="#/visualizer">
              Try the visualizer ↗
            </a>

            <a className="fig-button" href="#/topics">
              Explore topics →
            </a>
          </div>
        </div>

        <SortingDemo />
      </section>

      <section className="fig-topics-section">
        <div className="fig-container">
          <p className="fig-eyebrow">01 / TOPICS</p>

          <div className="fig-section-heading">
            <h2>Pick something to run</h2>

            <a className="fig-button" href="#/topics">
              View all topics →
            </a>
          </div>

          <div className="fig-card-grid">
            {FEATURED_TOPICS.map((topic) => (
              <a
                className="fig-topic-card fig-clickable-card"
                key={topic.slug}
                href={`#/topics/${topic.slug}`}
              >
                <div className="fig-card-top">
                  <span className="fig-topic-icon">{topic.symbol}</span>

                  <span className="fig-eyebrow">{topic.category}</span>
                </div>

                <h3>{topic.title}</h3>
                <p>{topic.description}</p>

                <div className="fig-card-bottom">
                  <span>{topic.difficulty}</span>
                  <span aria-hidden="true">↗</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="fig-how-section" id="how-it-works">
        <div className="fig-container">
          <p className="fig-eyebrow">02 / WORKFLOW</p>
          <h2>How it works</h2>

          <div className="fig-card-grid">
            {WORKFLOW.map((item, index) => (
              <article className="fig-workflow-card" key={item.title}>
                <span
                  className={`fig-step-number ${index === 0 ? "fig-first-step" : ""}`}
                >
                  0{index + 1}
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

function TopicPage({ slug }) {
  const group = TOPIC_GROUPS.find((item) =>
    item.topics.some(
      (topic) => topicSlug(topic) === slug
    )
  );

  const topic = group?.topics.find(
    (name) => topicSlug(name) === slug
  );

  if (!topic) {
    return (
      <main className="fig-container fig-library">
        <h1>Topic not found</h1>

        <a className="fig-button" href="#/topics">
          ← Back to topics
        </a>
      </main>
    );
  }

  return (
    <main className="fig-container fig-library">
      <a className="fig-button" href="#/topics">
        ← All topics
      </a>

      <div className="fig-lesson-heading">
        <p className="fig-eyebrow">
          VISUALIZER / {group.name}
        </p>

        <h1>{topic}</h1>
      </div>

      {slug === "bubble-sort" ? (
        <div className="fig-lesson-demo">
          <SortingDemo />
        </div>
      ) : (
        <div className="fig-lesson-preview">
          <h3>{topic}</h3>

          <p>
            The dedicated lesson visualization is not
            implemented yet. You can use the existing
            code visualizer to run your own code.
          </p>

          <a
            className="fig-button fig-button-primary"
            href="#/visualizer"
          >
            Open code visualizer ↗
          </a>
        </div>
      )}
    </main>
  );
}

function Footer() {
  return (
    <footer className="fig-footer">
      <div className="fig-container fig-footer-inner">
        <Logo />
        <p>A visual playground for curious programmers.</p>

        <nav className="fig-navigation">
          <a href="#/topics">Topics</a>
          <a href="#/how-it-works">How it works</a>
        </nav>
      </div>
    </footer>
  );
}

export default function Home({ route = "#/" }) {
  const isTopics = route === "#/topics";

  const isTopicPage = route.startsWith("#/topics/");

  const slug = isTopicPage
    ? route.slice("#/topics/".length)
    : null;

  useEffect(() => {
    if (route === "#/how-it-works") {
      document
        .getElementById("how-it-works")
        ?.scrollIntoView({
          block: "start",
        });
    } else {
      document
        .querySelector(".fig-home")
        ?.scrollTo(0, 0);
    }
  }, [route]);

  let page;

  if (isTopicPage) {
    page = <TopicPage key={slug} slug={slug} />;
  } else if (isTopics) {
    page = <TopicsLibrary />;
  } else {
    page = <LandingPage />;
  }

  return (
    <div className="fig-home">
      <Header />
      {page}
      <Footer />
    </div>
  );
}
