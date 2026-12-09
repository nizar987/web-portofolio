// Content for the Tandai pre-order page (app/pre-order). Facts come from the Tandai repo's README and landing page.
import type { StaticImageData } from "next/image";
import audioEditor from "@/app/pre-order/images/audio-editor.png";
import exportDialog from "@/app/pre-order/images/export.png";
import imageEditor from "@/app/pre-order/images/image-editor.png";
import importScreen from "@/app/pre-order/images/import.png";
import newProject from "@/app/pre-order/images/new-project.png";
import projects from "@/app/pre-order/images/projects.png";
import textEditor from "@/app/pre-order/images/text-editor.png";

/** Must match a key of preorderApps in apps/api/src/shop/preorders.store.ts. */
export const TANDAI_SLUG = "tandai";

export interface Screen {
  image: StaticImageData;
  alt: string;
  caption: string;
}

export interface DataType {
  id: string;
  label: string;
  title: string;
  summary: string;
  features: string[];
  exports: string;
  screen: Screen;
}

export interface Step {
  title: string;
  body: string;
  keys?: { key: string; action: string }[];
  screen?: Screen;
}

export interface Shortcut {
  key: string;
  action: string;
}

export interface Question {
  question: string;
  answer: string;
}

export const heroScreen: Screen = {
  image: textEditor,
  alt: "Tandai's text editor: a news sentence with Bandung tagged as a location and Ayu Rahmawati tagged as a person, label list on the right.",
  caption: "Text editor: select words, press a number, move on with Enter."
};

export const facts: { label: string; value: string }[] = [
  { label: "Status", value: "In development: manual mode is complete" },
  { label: "Data", value: "Text, images and audio" },
  { label: "Exports", value: "JSON, CSV, COCO and full backups" },
  { label: "Pre-order", value: "Free, no payment" }
];

export const dataTypes: DataType[] = [
  {
    id: "text",
    label: "Text",
    title: "Sentiment, topics and named entities",
    summary: "Import a CSV of news, reviews or chats and label it at keyboard speed.",
    features: [
      "Sentiment, topic classification and named entities (NER) in one project.",
      "Up to 9 custom labels, each on its own number key.",
      "Imports CSV (pick the text and id columns), JSONL, TXT and PDF up to 50 MB, with a preview first.",
      "PDFs are read in the browser, split by paragraph or by page."
    ],
    exports: "JSON and CSV (safe from spreadsheet formulas)",
    screen: heroScreen
  },
  {
    id: "images",
    label: "Images",
    title: "Bounding boxes and polygons",
    summary: "Draw objects on product photos, warehouse shots or documents.",
    features: [
      "Boxes with 8 resize handles, polygons with points you can add and remove.",
      "Zoom with Ctrl + wheel, pan with Space + drag, fit to screen with 0.",
      "Import many PNG, JPEG or WebP files at once, up to 50 MB each.",
      "Coordinates are saved in the original image's pixels."
    ],
    exports: "JSON and COCO",
    screen: {
      image: imageEditor,
      alt: "Tandai's image editor: a warehouse shelf photo with boxes labelled Kardus and Palet, object list on the right.",
      caption: "Image editor. The dashed AI suggestions shown here are part of AI assist, which is coming soon."
    }
  },
  {
    id: "audio",
    label: "Audio",
    title: "Segmented transcription",
    summary: "Turn calls, interviews or voice notes into timed transcripts.",
    features: [
      "Drag on the waveform to make a segment, or press N while it plays.",
      "Loop a segment, play at 0.5× to 2×, type exact start and end times.",
      "Optional speaker list, picked with number keys.",
      "MP3, WAV, OGG, M4A, FLAC and WebM up to 200 MB; long files open fast."
    ],
    exports: "JSON and CSV (one row per segment)",
    screen: {
      image: audioEditor,
      alt: "Tandai's audio editor: a waveform with three transcribed segments of a customer service call.",
      caption: "Audio editor. The AI transcription shown here is part of AI assist, which is coming soon."
    }
  }
];

export const steps: Step[] = [
  {
    title: "Create a project",
    body: "Name it, pick text, images or audio, tick the tasks you need and add your labels. Each label gets a number key.",
    screen: {
      image: newProject,
      alt: "The New project dialog with text selected, NER and sentiment ticked, and five entity labels numbered 1 to 5.",
      caption: "Pick the data type, tasks and labels."
    }
  },
  {
    title: "Import your data",
    body: "Drop in a file. Tandai shows the first rows, skips empty lines and tells you how many items it will add.",
    screen: {
      image: importScreen,
      alt: "The import screen previewing the first five rows of berita.csv, with the text and id columns chosen.",
      caption: "Preview before importing. Files never leave your browser."
    }
  },
  {
    title: "Label with the keyboard",
    body: "The editor saves as you go and times every item. Undo works everywhere, and you can search and filter the item list.",
    keys: [
      { key: "1–9", action: "Label" },
      { key: "Enter", action: "Done, next item" },
      { key: "S", action: "Skip" },
      { key: "Z", action: "Undo" }
    ]
  },
  {
    title: "Export the results",
    body: "Download JSON, CSV or COCO, only finished items if you like. A .tandai backup carries everything, files included.",
    screen: {
      image: exportDialog,
      alt: "The export dialog with JSON selected and a preview of the exported entities.",
      caption: "Choose a format and see a preview of the file."
    }
  }
];

export const privacyScreen: Screen = {
  image: projects,
  alt: "Tandai's project list: four projects with progress bars, and a note that data is stored in this browser.",
  caption: "Every project and its progress, stored in your browser."
};

export const privacyPoints: string[] = [
  "Your text, images, audio and labels stay in your browser. The server only knows your name, email and a one-way hashed password.",
  "Manual mode sends nothing outside the browser.",
  "Export any time, or download a full backup and restore it in another browser.",
  "Statistics show items done, average time per item and total time spent."
];

export const aiPoints: string[] = [
  "AI only suggests. A suggestion becomes a label after you accept it with Enter, or reject it with Esc.",
  "Every label records where it came from: manual, AI accepted or AI edited, and exports can include it.",
  "It will be off by default, per project, and works with the built-in AI or any OpenAI-compatible server, Ollama included.",
  "If the AI fails or you are offline, manual labelling keeps working."
];

export const shortcuts: Shortcut[] = [
  { key: "1–9", action: "Pick a label" },
  { key: "Shift + 1–3", action: "Positive, neutral, negative" },
  { key: "Enter", action: "Done and next" },
  { key: "S", action: "Skip item" },
  { key: "Z / Shift + Z", action: "Undo, redo" },
  { key: "Esc", action: "Cancel selection" },
  { key: "V · B · P", action: "Select, box, polygon" },
  { key: "Space", action: "Play or pause audio" },
  { key: "N", action: "New audio segment" },
  { key: "Alt + arrows", action: "Previous or next item" }
];

export const questions: Question[] = [
  {
    question: "Does pre-ordering cost anything?",
    answer: "No. You leave your email and I write to you when Tandai launches or reaches a milestone. Nothing else."
  },
  {
    question: "Is my data sent to a server?",
    answer:
      "Only your account (name, email and password) when you sign up and sign in. Text, images, audio and labels stay in your browser, and manual mode sends nothing out."
  },
  {
    question: "What happens if I clear my browser?",
    answer: "Your projects go with it. Download a backup now and then, and bring it back with Restore backup."
  },
  {
    question: "When is AI assist coming?",
    answer: "There is no date yet. Its switch already shows in the app as Coming soon, and everyone who pre-orders gets an email when it opens."
  },
  {
    question: "Can I use it on platforms that ban AI?",
    answer: "Yes. Manual mode uses no AI at all, so there is nothing to turn off."
  }
];
