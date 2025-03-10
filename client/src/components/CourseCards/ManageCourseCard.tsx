import { History } from "lucide-react";
import IconButton from "../Buttons/IconButton";
import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";
import { CommonCardProps } from "./Card";
import { useRouter } from "next/navigation";

const ManageCourseCard = ({ course }: CommonCardProps) => {
  const router = useRouter();

  const { _id, title, visibility, difficulty, students, price, updatedAt } =
    course;

  return (
    <>
      {/* INTERACTION ICON */}

      <div className="flex flex-col gap-2 items-center absolute top-4 right-4">
        <IconButton
          icon={"edit"}
          onClick={() => router.push(`/manageCourses/${_id}/editInfo`)}
        />
        <IconButton icon={"eye"} />
        <IconButton icon={"archive"} />
      </div>
      {/* TITLE SECTION */}
      <div className="h-fit flex-col justify-start items-start flex">
        <h3 className="text-lms-black-600">{title}</h3>
        {/* TODO: get rating for course */}
        {/* {rating ? (
            <div className="label-bold ">
              {rating}/5 <span className="label-sm">({reviews} reviews)</span>
            </div>
          ) : ( */}
        <div className="label-bold text-lms-black-100"> No Reviews</div>
        {/* )} */}
      </div>
      {/* INFO SECTION */}
      <div className="grid grid-cols-2 w-full h-fit gap-2 place-content-center">
        <DetailsRow
          text={visibility}
          icon="status"
          highlightColor={
            visibility === "Public" || visibility === "Private"
              ? "green"
              : visibility === "Draft"
              ? "yellow"
              : "red"
          }
        />

        {difficulty && <DetailsRow text={difficulty} icon="level" />}
        {/* <DetailsRow
            text={`${lessons} Lesson${lessons > 1 ? "s" : ""}`}
            icon={"lessons"}
          /> */}
        <DetailsRow
          text={`${students.length ? students.length : "No"} students`}
          icon="students"
        />
        {/* <DetailsRow text={`${lessons} lessons`} icon="lessons" /> */}
        <DetailsRow text={price ? `$${price}` : "Free"} icon="price" />
        {/* <DetailsRow text={duration} icon="duration" /> */}
      </div>
      {/* BUTTON SECTION */}
      <div className="flex justify-between items-center w-full ">
        <div className="flex h-fit gap-2 items-center">
          <History color="var(--black-100)" />
          <div className="label-sm" data-testid="updated-at">
            Updated: <br />
            {updatedAt}
          </div>
        </div>
        <LinkButton text={"Enter"} href={`/manageCourses/${_id}`} />
      </div>
    </>
  );
};

export default ManageCourseCard;
