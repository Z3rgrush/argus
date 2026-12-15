import { useState } from "react";
import { IsbnSearch } from "../features/title-intake/IsbnSearch";
import { ManualTitleForm } from "../features/title-intake/ManualTitleForm";
import { TitleCard } from "../features/title-intake/TitleCard";
import { searchTitles } from "../mock/data";
import type { TitleInfo } from "../types";

export function TitleScreen() {
  const [picked, setPicked] = useState<TitleInfo | null>(null);
  return (
    <>
      <h1>2. Title intake</h1>
      <p className="muted">Enter an ISBN and ARGUS looks up the basics: ISBN, title, author, imprint, genre and publication date. Try “Lighthouse”, “Priya” or the start of an ISBN.</p>
      {picked ? (
        <div className="card stack">
          <h3>Selected title</h3>
          <TitleCard title={picked} />
          <div className="actions"><button className="Button-uic Button-uic--outlined" onClick={() => setPicked(null)}>Change</button></div>
        </div>
      ) : (
        <>
          <div className="card stack"><IsbnSearch search={searchTitles} onSelect={setPicked} /></div>
          <details className="card"><summary>Can’t find it? Add the title by hand</summary><ManualTitleForm defaultImprint="Henry Holt and Co." onSubmit={setPicked} /></details>
        </>
      )}
    </>
  );
}
