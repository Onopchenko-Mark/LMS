import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";
import CardPrerequisites from "./CardPrerequisites";
import { CommonCardProps } from "./Card";
import handleAxiosError from "@/utils/handleAxiosError";
import api from "@/utils/axiosInstance";
import { useRouter } from "next/navigation";
import { saveIntent } from "@/utils/signInIntent";
import { useRef, useState } from "react";
import toast from "react-hot-toast";

const ExploreCourseCard: React.FC<CommonCardProps> = ({ course }) => {
  const { _id, description, prerequisites, price, difficulty, title } = course;
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const joiningRef = useRef(false); // set synchronously so a second click in the same frame is ignored

  const enroll = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault(); // the link only carries the button style; "#" is not a destination
    if (joiningRef.current) return;
    joiningRef.current = true;
    setJoining(true);
    try {
      await api.post(`courses/${_id}/join`);
      toast.success(`You joined ${title}`);
      // Stay in the joining state: the page is navigating away.
      router.replace("/currentCourses");
    } catch (error) {
      // Signed out: the join goes through once they have signed in.
      if ((error as { signedOut?: boolean }).signedOut) saveIntent({ join: _id });
      handleAxiosError(error);
      joiningRef.current = false;
      setJoining(false);
    }
  };

  return (
    <>
      {/* PREREQUISITE ICONS */}
      {prerequisites && <CardPrerequisites prerequisites={prerequisites} />}
      {/* HEART ICON */}
      {/* <IconButton icon={"heart"} className="absolute top-4 right-4" /> */}
      {/* IMAGE */}
      {/* TITLE SECTION */}
      <div
        className="flex w-full justify-between items-start gap-4"
        data-testid="explore-card"
      >
        <div className="min-w-0 h-fit flex-col justify-start items-start flex gap-2">
          <h3 className="text-lms-purple-500 [overflow-wrap:anywhere]">
            {title}
          </h3>
          {/* Long descriptions end after two lines, at a word */}
          <div className="label-sm text-lms-black-200 line-clamp-2 [overflow-wrap:anywhere]">
            {description}
          </div>
        </div>
        <h3 className="shrink-0 text-lms-purple-500 font-semibold">
          {price ? `$${price}` : "Free"}
        </h3>
      </div>
      {/* INFO SECTION */}
      <div className="w-full flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2 items-start justify-start">
          {difficulty && (
            <DetailsRow
              // Capitalize first letter of level
              text={difficulty}
              icon={"level"}
              highlightColor={
                difficulty === "Beginner"
                  ? "green"
                  : difficulty === "Intermediate"
                  ? "yellow"
                  : "red"
              }
            />
          )}

          {/* <DetailsRow text={duration} icon={"duration"} /> */}
        </div>
        {/* BUTTON SECTION */}
        <LinkButton
          className="whitespace-nowrap"
          text={joining ? "Joining..." : "Enrol Now"}
          href={"#"}
          disabled={joining}
          onClick={enroll}
        />
      </div>
    </>
  );
};

export default ExploreCourseCard;
