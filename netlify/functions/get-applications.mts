import type { Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

export default async (req: Request, context: Context) => {
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const store = getStore("innovaite-applications");
    
    const applicationsIndex = await store.get("applications-index", { type: 'json' }) || [];

    const url = new URL(req.url);
    const format = url.searchParams.get("format") || "json";

    if (format === "csv") {
      const applications = await Promise.all(
        applicationsIndex.map(async (indexEntry: any) => {
          return await store.get(indexEntry.id, { type: 'json' });
        })
      );

      const csvHeaders = [
        "Application ID",
        "Timestamp",
        "Full Name",
        "Email",
        "Phone",
        "Degree Program",
        "Year of Study",
        "LinkedIn",
        "GitHub",
        "Has Team",
        "Want Team Assignment",
        "Team Members",
        "First Track",
        "Second Track",
        "Motivation",
        "CV File"
      ];

      const escapeCsvField = (field: string) => {
        const stringField = String(field ?? "");
        if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
          return `"${stringField.replace(/"/g, '""')}"`;
        }
        return stringField;
      };

      const csvRows = applications.map((app: any) => [
        app.id,
        app.timestamp,
        app.fullName,
        app.email,
        app.phone,
        app.degreeProgram,
        app.yearOfStudy,
        app.linkedIn,
        app.github || "",
        app.hasTeam ? "Yes" : "No",
        app.wantTeamAssignment ? "Yes" : "No",
        app.teamMembers ? app.teamMembers.replace(/\n/g, " | ") : "",
        app.firstTrack,
        app.secondTrack,
        app.motivation.replace(/\n/g, " "),
        app.cvFileName || ""
      ]);

      const csvContent = [
        csvHeaders.map(escapeCsvField).join(','),
        ...csvRows.map((row: string[]) => row.map(escapeCsvField).join(','))
      ].join('\n');

      return new Response(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="innovaite-applications-${new Date().toISOString().split('T')[0]}.csv"`
        }
      });
    }

    const applications = await Promise.all(
      applicationsIndex.map(async (indexEntry: any) => {
        return await store.get(indexEntry.id, { type: 'json' });
      })
    );

    return new Response(
      JSON.stringify({ 
        success: true,
        count: applications.length,
        applications 
      }, null, 2),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("Error retrieving applications:", error);
    return new Response(
      JSON.stringify({ 
        error: "Failed to retrieve applications",
        details: error instanceof Error ? error.message : "Unknown error"
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
};
