import { notFound } from "next/navigation";
import { getNoteById } from "@/app/actions/notes";
import EditNoteClientPage from "./EditNoteClientPage";

export default async function EditNotePage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const noteId = params.id;

  const note = await getNoteById(noteId);

  if (!note) {
    notFound();
  }

  return <EditNoteClientPage note={note} />;
}
