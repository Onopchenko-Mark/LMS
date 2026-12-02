import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";
import CardPrerequisites from "./CardPrerequisites";
import { CommonCardProps } from "./Card";
import handleAxiosError from "@/utils/handleAxiosError";
import api from "@/utils/axiosInstance";
import { useRouter } from "next/navigation";
import { saveIntent } from "@/utils/signInIntent";

const ExploreCourseCard: React.FC<CommonCardProps> = ({ course }) => {
  const { _id, description, prerequisites, price, difficulty, title } = course;
  const router = useRouter();

  const enroll = async (_id: string) => {
    try {
      await api.post(`courses/${_id}/join`);
      setTimeout(() => {
        router.replace("/currentCourses"); // to redirect
      }, 5); // Delay (adjust as needed)
    } catch (error) {
      // Signed out: the join goes through once they have signed in.
      if ((error as { signedOut?: boolean }).signedOut) saveIntent({ join: _id });
      handleAxiosError(error);
    }
  };

  const handleEnrollClick = (
    _id: string,
    event: React.MouseEvent<HTMLAnchorElement>
  ) => {
    event.preventDefault(); // Prevent default link behavior
    enroll(_id);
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
          text={"Enrol Now"}
          href={"#"} // Provide a valid href (hash link)
          onClick={(event) => handleEnrollClick(_id, event)} // Pass event to handler
        />
      </div>
    </>
  );
};

export default ExploreCourseCard;
