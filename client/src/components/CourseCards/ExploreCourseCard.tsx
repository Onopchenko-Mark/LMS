import IconButton from "../Buttons/IconButton";
import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";
import CardPrerequisites from "./CardPrerequisites";
import { CommonCardProps } from "./Card";
import handleAxiosError from "@/utils/handleAxiosError";
import api from "@/utils/axiosInstance";

const ExploreCourseCard: React.FC<CommonCardProps> = ({ course }) => {
  const { _id, description, prerequisites, price, difficulty, title } = course;

  // Crops very long descriptions
  const croppedDescription =
    description.length >= 70 ? `${description.slice(0, 67)}...` : description;

  const enroll = async (_id: string) => {
    try {
      await api.post(`courses/${_id}/join`);
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <>
      {/* PREREQUISITE ICONS */}
      {prerequisites && <CardPrerequisites prerequisites={prerequisites} />}
      {/* HEART ICON */}
      <IconButton icon={"heart"} className="absolute top-4 right-4" />
      {/* IMAGE */}
      {/* TITLE SECTION */}
      <div
        className="flex w-full justify-between items-start gap-4"
        data-testid="explore-card"
      >
        <div className="h-fit flex-col justify-start items-start flex gap-2">
          <h3 className="text-lms-purple-500 text-wrap break-words whitespace-normal break-all">
            {title}
          </h3>
          <div className="label-sm text-lms-black-200 text-wrap break-words whitespace-normal break-all">
            {croppedDescription}
          </div>
        </div>
        <h3 className="text-lms-purple-500 font-semibold">
          {price ? `$${price}` : "Free"}
        </h3>
      </div>
      {/* INFO SECTION */}
      <div className="w-full flex justify-between">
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
          text={"Enrol Now"}
          href={"/currentCourses"}
          onClick={() => enroll(_id)}
        />
      </div>
    </>
  );
};

export default ExploreCourseCard;
