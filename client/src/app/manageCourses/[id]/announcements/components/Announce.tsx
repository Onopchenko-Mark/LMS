import { Announcement } from "@/schema/announcement.types";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

type AnnounceProps = {
  key: number;
  announcement: Announcement;
};

const Announce = ({ key, announcement }: AnnounceProps) => {
  // Announcement
  const { title, description, createdAt, author } = announcement;

  // Chevron
  const [chevronDown, setChevronDown] = useState<boolean>(false);

  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  return (
    <div className="flex flex-col h-fit w-full gap-0 relative" key={key}>
      {/* TOP SECTION */}
      <div className="flex gap-4 w-full justify-start items-center">
        {/* TITLE */}
        <h3>{title}</h3>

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
        <div className="w-full flex flex-col gap-4 px-8 py-4  bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
          <div className="label-sm w-full">{description}</div>
          <div className="label-sm w-fit ml-auto">
            {createdAt} <br />
            {author.username}
          </div>
        </div>
      )}
    </div>
  );
};

export default Announce;
