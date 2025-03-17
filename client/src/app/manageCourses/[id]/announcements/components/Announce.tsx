import Button from "@/components/Buttons/Button";
import IconButton from "@/components/Buttons/IconButton";
import Input from "@/components/Inputs/Input";
import { Announcement } from "@/schema/announcement.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { convertTime } from "@/utils/timeConverter";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

type AnnounceProps = {
  announcement: Announcement;
};

const Announce = ({ announcement }: AnnounceProps) => {
  // Announcement
  const { _id, title, content, createdAt, postedBy } = announcement;

  // Chevron
  const [chevronDown, setChevronDown] = useState<boolean>(false);

  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  // Delete
  const handleDelete = async () => {
    try {
      await api.delete(`announcements/${_id}`);
      toast.success(`Successfully delete the announcement with title ${title}`);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  // Edit
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false);

  const EditAnnounceModal = () => {
    const [editTitle, setEditTitle] = useState<string>(title);
    const [editContent, setEditContent] = useState<string>(content);

    const onSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        await api.patch(`announcements/${_id}`, {
          title: editTitle,
          content: editContent,
        });
        toast.success(`Successfully edit the announcement.`);
        setEditModalOpen(false);
      } catch (error) {
        handleAxiosError(error);
      }
    };

    return (
      <div
        className="fixed inset-0 backdrop-blur-sm justify-center items-center gap-2.5 inline-flex z-50 py-12"
        style={{
          background:
            "radial-gradient(105.86% 61.37% at 50% 50%, rgba(0, 0, 0, 0.60) 0%, rgba(58, 58, 58, 0.60) 100%)",
        }}
      >
        <div className="px-24 w-[35vw] max-h-[80vh] py-12 bg-white rounded-2xl flex-col justify-start items-center gap-12 inline-flex overflow-y-scroll relative no-scrollbar">
          <IconButton
            onClick={() => setEditModalOpen(false)}
            icon={"close"}
            className="absolute top-4 right-4"
          />
          <h3 className="w-full text-center">Edit Announcement</h3>
          <form
            onSubmit={onSubmit}
            className="w-full h-fit flex flex-col gap-4 items-center"
          >
            <Input
              type="text"
              name="title"
              label={"Title"}
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <Input
              type="textarea"
              label={"Content"}
              name={"content"}
              rows={3}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
            />
            <Button
              type="submit"
              text="Edit Announcement"
              appearanceType="normal"
            />
          </form>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="flex flex-col h-fit w-full gap-0 relative">
        <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
          {/* TITLE */}
          <div className="flex gap-4 w-full justify-start items-center">
            <h3>{title}</h3>
          </div>

          {/* TOGGLE */}
          {chevronDown ? (
            <ChevronDown
              color="var(--black-200)"
              size={28}
              onClick={toggleChevron}
            />
          ) : (
            <ChevronUp
              color="var(--black-200)"
              size={28}
              onClick={toggleChevron}
            />
          )}
        </div>
        {chevronDown && (
          <div className="w-full flex flex-col gap-4 px-8 py-4 bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
            <div className="label-sm w-full">{content}</div>
            <div className="label-sm w-fit ml-auto">
              {convertTime(createdAt)} <br />
              {postedBy}
            </div>

            <div className="flex gap-4 justify-end">
              <Button
                text={"Delete"}
                appearanceType={"normal"}
                onClick={handleDelete}
              />
              <Button
                text={"Edit"}
                appearanceType={"normal"}
                onClick={() => setEditModalOpen(true)}
              />
            </div>
          </div>
        )}
      </div>
      {editModalOpen && <EditAnnounceModal />}
    </>
  );
};

export default Announce;
