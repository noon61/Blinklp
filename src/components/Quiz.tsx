// 計測中に解くコード読み問題（元LP blink-demo.js の nextQuestion を移植）。
// 「画面を読む作業」を再現するためのもので、正解数はランクに影響しない。
import { useState } from "react";

interface Question {
  snippet: string;
  answer: number;
  options: number[];
}

function makeQuestion(index: number): Question {
  const a = 1 + Math.floor(Math.random() * 6);
  const b = 2 + Math.floor(Math.random() * 5);
  const nums = [a, b, a + b, b + 1];
  const tasks: [string, () => number][] = [
    ["xs.map(x => x * 2)[2]", () => nums.map((x) => x * 2)[2]],
    [`xs.filter(x => x > ${b}).length`, () => nums.filter((x) => x > b).length],
    ["xs.slice(1, 3).reduce((s, x) => s + x, 0)", () => nums.slice(1, 3).reduce((s, x) => s + x, 0)],
    ["new Set(xs).size", () => new Set(nums).size],
    ["xs.find(x => x % 2 === 0)", () => nums.find((x) => x % 2 === 0) ?? NaN],
    ["xs.indexOf(Math.max(...xs))", () => nums.indexOf(Math.max(...nums))],
    ["xs.reverse().at(-2)", () => [...nums].reverse().at(-2)!],
  ];
  const [expression, solve] = tasks[index % tasks.length];
  const answer = solve();
  const first = Math.max(0, answer - Math.floor(Math.random() * 3));
  const pool = [first, first + 1, first + 2];
  const options: number[] = [];
  while (pool.length) options.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return {
    snippet: `const xs = [${nums.join(", ")}];\nconst result = ${expression};\nconsole.log(result);`,
    answer,
    options,
  };
}

interface Props {
  /** 顔が計測できている間だけ回答できる */
  enabled: boolean;
  onProgress(answered: number, correct: number): void;
}

export function Quiz({ enabled, onProgress }: Props) {
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [question, setQuestion] = useState(() => makeQuestion(0));
  const [feedback, setFeedback] = useState("");

  const choose = (value: number) => {
    const ok = value === question.answer;
    const nextAnswered = answered + 1;
    const nextCorrect = correct + (ok ? 1 : 0);
    setAnswered(nextAnswered);
    setCorrect(nextCorrect);
    setFeedback(`第${nextAnswered}問　${ok ? "正解！" : `正解は ${question.answer} でした`}`);
    setQuestion(makeQuestion(nextAnswered));
    onProgress(nextAnswered, nextCorrect);
  };

  return (
    <article className="quiz">
      <h3 aria-live="polite">第{answered + 1}問　何が出力される？</h3>
      <pre>
        <code>{question.snippet}</code>
      </pre>
      <div className="row">
        {question.options.map((option) => (
          <button key={option} className="btn btn-ghost" type="button" disabled={!enabled} onClick={() => choose(option)}>
            {option}
          </button>
        ))}
      </div>
      <p role="status" className="quiz-feedback">
        {feedback}
      </p>
    </article>
  );
}
