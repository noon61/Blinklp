import { useState } from "react";

const questions = [
  ["!true", "false", "! は true と false を反転します。"],
  ["!!false", "false", "2回反転すると元の値に戻ります。"],
  ["!0", "true", "数値の 0 は false として扱います。"],
  ['!"!"', "false", "中身のある文字列は true として扱います。"],
  ['!!""', "false", "空文字列は false。2回反転しても false です。"],
  ["3 !== '3'", "true", "数値と文字列は型が異なります。"],
  ["!(4 > 2)", "false", "4 > 2 は true。それを反転します。"],
  ["![]", "false", "空の配列も true として扱います。"],
  ["!!null", "false", "null を真偽値にすると false です。"],
  ["!false && !true", "false", "右側が false なので、両方は成立しません。"],
  ["!(false || false)", "true", "括弧の中が false なので反転すると true です。"],
  ["!(!0 && 1)", "false", "!0 は true。括弧の中の結果は 1 です。"],
];

function pickIndex(count: number, previous = -1) {
  if (previous < 0) return Math.floor(Math.random() * count);
  return (previous + 1 + Math.floor(Math.random() * (count - 1))) % count;
}

const activities = ["code", "find"] as const;
export type Activity = typeof activities[number];

export function nextActivity(previous?: Activity): Activity {
  return activities[pickIndex(activities.length, previous ? activities.indexOf(previous) : -1)];
}

export type QuizScore = { answered: number; correct: number };

export function countAnswer(score: QuizScore, correct: boolean): QuizScore {
  return { answered: score.answered + 1, correct: score.correct + Number(correct) };
}

export function scoreText(activity: Activity | undefined, score: QuizScore) {
  if (activity === "code") return `コードクイズ　${score.answered}問中${score.correct}問正解`;
  if (activity === "find") return `「!」探し　${score.correct}個発見`;
  return "";
}

type PlayProps = { score: QuizScore; onAnswer(correct: boolean): void };

function CodeQuiz({ score, onAnswer }: PlayProps) {
  const [index, setIndex] = useState(() => pickIndex(questions.length));
  const [choice, setChoice] = useState("");
  const [code, answer, hint] = questions[index];
  return (
    <>
      <div className="code-heading">
        <h3>JavaScript の「!」</h3>
        <span>{score.answered}問中{score.correct}問正解</span>
      </div>
      <p>この式の結果はどっち？</p>
      <pre><code>{code}</code></pre>
      <div className="answers">
        {["true", "false"].map(value => (
          <button className="btn btn-ghost" key={value} disabled={!!choice}
            aria-pressed={choice === value} onClick={() => {
              setChoice(value);
              onAnswer(value === answer);
            }}>{value}</button>
        ))}
      </div>
      <p role="status">{choice && (choice === answer ? "正解！ " : `答えは ${answer}。 `) + hint}</p>
      {choice && <button className="btn" onClick={() => {
        setIndex(pickIndex(questions.length, index));
        setChoice("");
      }}>次の問題 →</button>}
    </>
  );
}

const symbols = ["¡", "i", "?", "1", "│", "l"];
function FindMark({ score, onAnswer }: PlayProps) {
  const [target, setTarget] = useState(() => pickIndex(30));
  const [symbol, setSymbol] = useState(() => pickIndex(symbols.length));
  const [miss, setMiss] = useState(false);
  return (
    <>
      <h3>「!」をひとつ探してタップ</h3>
      <div className="mark-grid">
        {Array.from({ length: 30 }, (_, i) => (
          <button key={i} onClick={() => {
            onAnswer(i === target);
            setMiss(i !== target);
            if (i !== target) return;
            setTarget(pickIndex(30, target));
            setSymbol(pickIndex(symbols.length, symbol));
          }}>{i === target ? "!" : symbols[symbol]}</button>
        ))}
      </div>
      <p role="status">{miss ? "もう一度探してみよう" : `見つけた数　${score.correct}`}</p>
    </>
  );
}

export function Quiz({ mode, progress, ...play }: PlayProps & { mode: "code" | "find"; progress: number | null }) {
  return (
    <article className={`challenge ${mode}-challenge`}>
      {progress !== null && <progress aria-label="計測の進み具合" value={progress} max={1} />}
      {mode === "code" ? <CodeQuiz {...play} /> : <FindMark {...play} />}
    </article>
  );
}
