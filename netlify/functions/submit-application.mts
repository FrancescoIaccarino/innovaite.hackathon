import type { Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import * as nodemailer from "nodemailer";

interface ApplicationData {
  fullName: string;
  email: string;
  phone: string;
  degreeProgram: string;
  yearOfStudy: string;
  linkedIn: string;
  github?: string;
  hasTeam: boolean;
  wantTeamAssignment: boolean;
  teamMembers?: string;
  firstTrack: string;
  secondTrack: string;
  motivation: string;
  cvFileName?: string;
  cvData?: string;
}

interface StoredApplication extends ApplicationData {
  id: string;
  timestamp: string;
}

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const data: ApplicationData = await req.json();

    const applicationId = `app_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const timestamp = new Date().toISOString();
    
    const storedApplication: StoredApplication = {
      ...data,
      id: applicationId,
      timestamp,
    };

    const store = getStore("innovaite-applications");
    await store.setJSON(applicationId, storedApplication);

    if (data.cvData && data.cvFileName) {
      const cvBuffer = Buffer.from(data.cvData, 'base64');
      await store.set(`cv_${applicationId}`, cvBuffer);
    }

    const applicationsIndex = await store.get("applications-index", { type: 'json' }) || [];
    applicationsIndex.push({
      id: applicationId,
      timestamp,
      fullName: data.fullName,
      email: data.email,
    });
    await store.setJSON("applications-index", applicationsIndex);

    if (Netlify.env.get("GMAIL_USER") && Netlify.env.get("GMAIL_APP_PASSWORD")) {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: Netlify.env.get("GMAIL_USER"),
            pass: Netlify.env.get("GMAIL_APP_PASSWORD"),
          },
        });

        const htmlContent = `
          <h2>New INNOVAITE Application</h2>
          <p><strong>Application ID:</strong> ${applicationId}</p>
          <p><strong>Submission Time:</strong> ${new Date(timestamp).toLocaleString()}</p>
          
          <h3>Personal Information</h3>
          <ul>
            <li><strong>Full Name:</strong> ${data.fullName}</li>
            <li><strong>Email:</strong> ${data.email}</li>
            <li><strong>Phone:</strong> ${data.phone}</li>
            <li><strong>Degree Program:</strong> ${data.degreeProgram}</li>
            <li><strong>Year of Study:</strong> ${data.yearOfStudy}</li>
          </ul>

          <h3>Profile</h3>
          <ul>
            <li><strong>LinkedIn:</strong> <a href="${data.linkedIn}">${data.linkedIn}</a></li>
            ${data.github ? `<li><strong>GitHub:</strong> <a href="${data.github}">${data.github}</a></li>` : ''}
          </ul>

          <h3>Team Participation</h3>
          <ul>
            <li><strong>Has Team:</strong> ${data.hasTeam ? 'Yes' : 'No'}</li>
            <li><strong>Wants Team Assignment:</strong> ${data.wantTeamAssignment ? 'Yes' : 'No'}</li>
            ${data.teamMembers ? `<li><strong>Team Members:</strong><br><pre>${data.teamMembers}</pre></li>` : ''}
          </ul>

          <h3>Track Preferences</h3>
          <ul>
            <li><strong>1st Choice:</strong> ${data.firstTrack}</li>
            <li><strong>2nd Choice:</strong> ${data.secondTrack}</li>
          </ul>

          <h3>Motivation</h3>
          <p>${data.motivation.replace(/\n/g, '<br>')}</p>
        `;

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

        const csvRow = [
          applicationId,
          timestamp,
          data.fullName,
          data.email,
          data.phone,
          data.degreeProgram,
          data.yearOfStudy,
          data.linkedIn,
          data.github || "",
          data.hasTeam ? "Yes" : "No",
          data.wantTeamAssignment ? "Yes" : "No",
          data.teamMembers ? data.teamMembers.replace(/\n/g, " | ") : "",
          data.firstTrack,
          data.secondTrack,
          data.motivation.replace(/\n/g, " "),
          data.cvFileName || ""
        ];

        const escapeCsvField = (field: string) => {
          if (field.includes(',') || field.includes('"') || field.includes('\n')) {
            return `"${field.replace(/"/g, '""')}"`;
          }
          return field;
        };

        const csvContent = [
          csvHeaders.map(escapeCsvField).join(','),
          csvRow.map(escapeCsvField).join(',')
        ].join('\n');

        const mailOptions: nodemailer.SendMailOptions = {
          from: Netlify.env.get("GMAIL_USER"),
          to: Netlify.env.get("GMAIL_USER"),
          subject: `INNOVAITE Application - ${data.fullName}`,
          html: htmlContent,
          replyTo: data.email,
          attachments: [
            {
              filename: `application_${data.fullName.replace(/\s+/g, '_')}_${Date.now()}.csv`,
              content: csvContent,
              contentType: 'text/csv',
            }
          ],
        };

        if (data.cvData && data.cvFileName) {
          mailOptions.attachments!.push({
            filename: data.cvFileName,
            content: data.cvData,
            encoding: "base64",
          });
        }

        await transporter.sendMail(mailOptions);
      } catch (emailError) {
        console.error("Email sending failed (data still saved):", emailError);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Application submitted successfully",
        applicationId 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("Error submitting application:", error);
    return new Response(
      JSON.stringify({ 
        error: "Failed to submit application",
        details: error instanceof Error ? error.message : "Unknown error"
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
};
