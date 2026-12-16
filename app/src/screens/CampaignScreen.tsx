import { CampaignCreateForm } from "../features/campaign-creation/CampaignCreateForm";
import type { NewCampaignInput } from "../types";
import { go, useFlow } from "../flow";
import { uploadAsset } from "../lib/launchApi";
import { SAMPLE_TITLES } from "../mock/data";

export function CampaignScreen() {
  const { setCampaign, setDrafted, accountId } = useFlow();
  const upload = async (file: File) => {
    if (!accountId) return { state: "error" as const, message: "Choose an ad account in step 1 first." };
    const r = await uploadAsset(accountId, file);
    return r.ok && r.asset
      ? { state: "done" as const, remoteId: r.asset.id, url: r.asset.url, dryRun: r.asset.dryRun }
      : { state: "error" as const, message: r.error ?? "The upload failed." };
  };
  const submit = (input: NewCampaignInput) => {
    const t = SAMPLE_TITLES.find((x) => x.isbn === input.isbn);
    // The first uploaded image and video are the ones the ads use.
    const image = input.assets.find((a) => a.kind === "image" && a.upload?.state === "done");
    const video = input.assets.find((a) => a.kind === "video" && a.upload?.state === "done");
    setCampaign({
      isbn: input.isbn, title: t ? t.title.replace("[Sample] ", "") : `ISBN ${input.isbn}`, goal: input.goal, startDate: input.startDate, endDate: input.endDate,
      imageHash: image?.upload?.remoteId, imageUrl: image?.upload?.url, videoId: video?.upload?.remoteId,
    });
    setDrafted(true);
    go("planner");
  };
  return (
    <>
      <h1>2. Campaign creation</h1>
      <CampaignCreateForm onSubmit={submit} uploadAsset={upload} />
    </>
  );
}
