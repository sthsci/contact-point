import { applyCommand, blankFields, londonDate } from "./domain.ts";
import type { Person, WorkspaceData, Session, Fields } from "./domain.ts";

export async function makeDemo(now = new Date()): Promise<WorkspaceData> {
  const month = londonDate(now).slice(0, 7);
  const year = Number(month.slice(0, 4));
  const n = Number(month.slice(5));
  const last = new Date(Date.UTC(year, n, 0)).toISOString().slice(0, 10);
  const people: Person[] = [
    {
      id: "admin",
      name: "Jordan Ellis",
      role: "admin",
      email: "department@example.test",
    },
    {
      id: "supervisor",
      name: "Dr Maya Patel",
      role: "supervisor",
      email: "maya.patel@example.test",
    },
    {
      id: "supervisor-2",
      name: "Dr Theo Brooks",
      role: "supervisor",
      email: "theo.brooks@example.test",
    },
    ...[
      "Alex Morgan",
      "Sofia Chen",
      "Daniel Okafor",
      "Leila Hassan",
      "Oliver Kim",
      "Amara Wilson",
      "Noah Rossi",
    ].map(
      (name, i): Person => ({
        id: i === 0 ? "student" : `student-${i}`,
        name,
        role: "student",
        email: `${name.toLowerCase().replaceAll(" ", ".")}@example.test`,
        cid: `DEMO-${String(i + 1).padStart(4, "0")}`,
        supervisorId: i === 6 ? "supervisor-2" : "supervisor",
        programme:
          i % 2 ? "PhD · Molecular Biosciences" : "PhD · Life Sciences",
      }),
    ),
  ];
  let data: WorkspaceData = {
    people,
    cycles: [
      {
        id: month,
        due: last,
        label: new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-GB", {
          month: "long",
          year: "numeric",
          timeZone: "Europe/London",
        }),
      },
    ],
    meetings: [],
  };
  for (let i = 1; i <= 6; i++) {
    const person = people.find((p) => p.id === `student-${i}`)!;
    const session: Session = {
      person,
      demo: true,
      identity: "fictional-demo-persona",
    };
    const created = await applyCommand(
      data,
      session,
      { action: "create", cycleId: month },
      now,
    );
    data = created.data;
    const fields: Fields = {
      ...blankFields(),
      meetingDate: londonDate(now),
      supervisorsPresent: people.find((p) => p.id === person.supervisorId)!
        .name,
      discussion:
        "Reviewed progress on the current research project and discussed the latest analysis. Agreed the next set of experiments and the priorities for the coming month. Discussed practical challenges and available support.",
      courses:
        i % 2
          ? "Research data management\nIntroduction to statistical modelling"
          : "No courses attended this month.",
      nextMeeting: new Date(Date.UTC(year, n, 15)).toISOString().slice(0, 10),
    };
    const saved = await applyCommand(
      data,
      session,
      {
        action: i === 6 ? "save" : "submit",
        id: created.meetingId,
        revision: 1,
        fields,
        signature: { name: person.name, method: "typed", consent: true },
      },
      now,
    );
    data = saved.data;
    if (i <= 3) {
      const supervisor = people.find((p) => p.id === person.supervisorId)!;
      data = (
        await applyCommand(
          data,
          {
            person: supervisor,
            demo: true,
            identity: "fictional-demo-persona",
          },
          {
            action: "approve",
            id: created.meetingId,
            revision: 2,
            signature: {
              name: supervisor.name,
              method: "typed",
              consent: true,
            },
          },
          now,
        )
      ).data;
    }
    data.meetings.find((m) => m.id === created.meetingId)!.sample = true;
  }
  return data;
}
