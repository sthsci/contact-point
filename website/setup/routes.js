const readme = "https://github.com/sthsci/contact-point/blob/main/README.md";
const clone = "git clone https://github.com/sthsci/contact-point.git\ncd contact-point";
const start = "npm run dev -- --host 127.0.0.1 --strictPort";
const prerequisites = {
  title: "Prepare the computer", owner: "Evaluator or ICT", where: "On the computer that will run the application",
  instruction: "Install Node.js 24 LTS with npm and Git using approved software channels. On Windows, use a WSL2 Linux terminal and install these tools inside it. Obtain access to the private repository before cloning.",
  commands: "node --version\nnpm --version\ngit --version",
  expected: "All three commands print a version. The project is checked in CI with Node.js 24; the setup command requires Node.js 24 or newer.",
  help: "A command-not-found message means the tool is missing from this terminal. Reopen the terminal after installation. Ask ICT for approved installation or network-proxy settings on a managed device.",
  links: [["Node.js downloads", "https://nodejs.org/en/download"], ["Git installation", "https://git-scm.com/downloads"], ["Microsoft WSL installation", "https://learn.microsoft.com/en-us/windows/wsl/install"]],
};
const source = {
  title: "Get the source", owner: "Evaluator or ICT", where: "Terminal · your chosen working folder",
  instruction: "Clone the private repository, then enter its contact-point folder. Authenticate through your approved GitHub credential method. Do not put a token into the command or clone URL.",
  commands: clone,
  expected: "The new contact-point folder contains README.md, package.json, package-lock.json, app, scripts and drizzle. Run subsequent npm commands from this folder.",
  help: "Repository not found usually means access is missing or the wrong account is authenticated. Ask the owner for repository access. If you already have a clone, enter that folder and use the update procedure instead of cloning over it.",
  links: [["Repository", "https://github.com/sthsci/contact-point"], ["README troubleshooting", readme + "#installation-troubleshooting"]],
};
const setup = {
  title: "Install and initialise", owner: "Evaluator or ICT", where: "Terminal · inside contact-point",
  instruction: "Run the setup command and let each stage finish. It installs the pinned dependencies, builds the application and applies pending migrations to the local database. No cloud account or mail credentials are needed.",
  commands: "npm run setup:local",
  expected: "Three numbered stages finish, followed by Local setup complete. Existing local records are retained; the command does not start the web server.",
  help: "The command stops at a failed stage. Resolve the first error before retrying. For blocked downloads or certificate errors, use ICT's proxy and certificate configuration; do not disable TLS checks. The README gives separate commands for each stage.",
  links: [["Detailed setup and expected results", readme + "#local-installation-and-evaluation"]],
};
const open = {
  title: "Start and open", owner: "Evaluator", where: "Keep this terminal open; use a browser on the same computer",
  instruction: "Start the server, then open http://127.0.0.1:5173. Select Open your workspace if a welcome screen appears. No Imperial or Microsoft 365 credentials are needed for this evaluation.",
  commands: start,
  expected: "The terminal remains running and prints a local URL. The page shows the Imperial wordmark, application title and Administrator, Supervisor and Student controls.",
  help: "If the page cannot connect, check that the terminal is still running. If port 5173 is occupied, use --port 5174 before --host and open port 5174 instead. Keep the server bound to 127.0.0.1.",
  links: [["Open the local application", "http://127.0.0.1:5173"]],
};
const trial = {
  title: "Complete the first record", owner: "DoLS evaluator", where: "In the application browser tab",
  instruction: "Select Student and create Alex Morgan's meeting. Enter a meeting date no later than today and a later next meeting date, then sign as Alex Morgan. Select Supervisor, open the same record and sign as Dr Maya Patel. Select Administrator to review the completed record. Try an absence request and a PDF too.",
  expected: "The meeting is Complete with both signatures. The three-role absence process reaches Recorded and notification confirmed. Email remains a preview; use a fictional notification reference when simulating absence recording.",
  help: "Use the exact fictional account name shown in each signing dialog. A student-signed record is locked until the supervisor requests a correction. The role guides explain each status.",
  links: [["Walkthrough", "simulator-guide.html"], ["Administrator guide", "administrator.html"]],
};
export const routes = {
  demo: {
    title: "Try the interface without installing software", description: "Suitable for students, supervisors and administrators who want to understand the workflow.",
    nodes: ["Public demo", "Your browser tab", "Fictional records"], storage: "Records stay in browser-tab memory. Refreshing starts again. Downloaded PDFs and CSVs remain on your device.",
    steps: [
      {title:"Open the simulator",owner:"Any evaluator",where:"In your browser",instruction:"Open the public simulator. No repository access or account is needed. Keep this guide open separately while exploring the application.",expected:"The overview displays role buttons and fictional student records.",help:"Use a current browser with JavaScript enabled. Reload if the first load fails.",links:[["Open interactive simulator","index.html"]]},
      trial,
      {title:"Explore and reset",owner:"Any evaluator",where:"In the simulator",instruction:"Try Email participants, Student rights and the role guide. Select Reset demo to start again. Share the simulator's public URL when inviting colleagues to evaluate it.",expected:"Email produces a saved preview, and resetting restores the original fictional examples.",help:"A shared simulator record link does not transfer your tab's records to another visitor. Use the local route to evaluate persistence.",links:[["DoLS operating manual",readme]]},
    ],
  },
  local: {
    title: "Install a persistent local evaluation", description: "The recommended installation route for one evaluator. Setup is followed by a separate start command.",
    nodes: ["Browser on your computer", "Local application", "Local database"], storage: "The application database is in contact-point/.wrangler/state/ on this computer. It survives browser refresh and server restart.",
    steps: [prerequisites,source,setup,open,trial,
      {title:"Stop, restart and update",owner:"Evaluator or ICT",where:"Terminal · inside contact-point",instruction:"Press Ctrl+C in the server terminal to stop it. To restart, run the command below. Do not rerun setup just to reopen the application. Back up the local state while the server is stopped before an update if the evaluation records are needed.",commands:start,expected:"The server restarts at the same address and the saved records remain available.",help:"Do not remove .wrangler/state to fix an installation error. It contains the local records. Follow the README's update procedure when changing source versions.",links:[["Updates and local data",readme+"#5-stop-restart-and-update"]]},
    ],
  },
  vm: {
    title: "Evaluate on a remote Linux machine or Imperial VM", description: "The application runs on the VM. An SSH tunnel lets the evaluator use it through their own browser.",
    nodes: ["Your computer", "SSH tunnel", "VM: app + database"], storage: "Records remain in contact-point/.wrangler/state/ on the VM. The SSH tunnel carries the connection; it does not copy the database to your computer.",
    steps: [
      {title:"Arrange the VM and access",owner:"DoLS and ICT",where:"Imperial service request and approved access process",instruction:"Ask ICT for an evaluation VM, SSH access, GitHub repository access and Node.js 24 LTS with npm and Git. Use fictional records. The request guidance supplied for this project places cost estimates at the bottom of the form; confirm them with ICT.",expected:"You have a VM hostname, SSH username and approved authentication method. ICT has confirmed network or VPN requirements.",help:"An allocated VM does not install the app or approve a departmental production service. A domain is unnecessary for this tunnel-based evaluation.",links:[["Imperial VM request","https://servicemgt.imperial.ac.uk/ask?id=sc_cat_item&sys_id=6df053171b3afc10d96ceb91b24bcb2d"],["VM and domain guidance",readme+"#requesting-an-imperial-vm-and-domain"]]},
      {title:"Connect to the VM",owner:"Evaluator or ICT",where:"Terminal A · on your own computer",instruction:"Replace your-username and your-vm-hostname with the details provided by ICT. Keep Terminal A open. Check any unfamiliar host-key prompt through ICT's approved procedure.",commands:"ssh your-username@your-vm-hostname\nnode --version\nnpm --version\ngit --version",expected:"The shell prompt belongs to the VM. All three version commands run on the VM.",help:"Check VPN, hostname and SSH access with ICT if the connection fails. Install the tools on the VM if its shell cannot find them.",links:[["Remote evaluation instructions",readme+"#remote-machine-or-vm-evaluation"]]},
      {...setup,title:"Install on the VM",where:"Terminal A · in the remote VM shell",instruction:"Clone the source on the VM, enter the project directory and run setup there. The dependencies, build and local evaluation database are created on the VM.",commands:clone+"\nnpm run setup:local"},
      {...open,title:"Start on the VM",where:"Terminal A · inside contact-point on the VM",instruction:"Run the command below on the VM and keep Terminal A open. Its loopback address is local to the VM; the next step connects your own browser to it.",expected:"The VM's terminal prints the local application URL and stays running. Do not expose port 5173 publicly.",links:[]},
      {title:"Open the SSH tunnel",owner:"Evaluator",where:"Terminal B · a new terminal on your own computer",instruction:"Replace the same username and hostname, then run the forwarding command in Terminal B. Leave both terminals open and browse to http://127.0.0.1:5173 on your computer.",commands:"ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:5173:127.0.0.1:5173 your-username@your-vm-hostname",expected:"Terminal B may be silent and does not return a shell prompt. Your browser displays the VM's application at the local address.",help:"If your local port 5173 is occupied, change only the first 5173 in the forwarding argument to 5174 and browse to port 5174. Stop with Ctrl+C in each terminal when finished.",links:[["Open through the tunnel","http://127.0.0.1:5173"]]},
      {...trial,title:"Test and hand over the evaluation",instruction:trial.instruction+" Record the source revision and test results for ICT. This evaluation uses simulated identities, so it cannot verify separate institutional accounts."},
    ],
  },
  pilot: {
    title: "Prepare an ICT-managed departmental pilot", description: "This route identifies decisions and implementation work. It is not an automated production installer.",
    nodes: ["DoLS specification", "ICT implementation", "Separate-account pilot"], storage: "ICT must record the approved database, backup, log and mail-copy locations before real student records are used.",
    steps: [
      {title:"Name the responsible team",owner:"DoLS service owner",where:"Departmental service record",instruction:"Agree the academic owner, administrator and deputy, ICT operator, privacy contact and support route. Confirm the reporting procedure, form wording, signature method and absence notification process.",expected:"The department has an accountable owner and a written specification for the pilot.",help:"Use the responsibility table in the README. The application does not appoint institutional contacts or decide visa policy.",links:[["DoLS responsibilities",readme+"#dols-service-responsibilities"]]},
      {title:"Choose the hosting route",owner:"ICT and service owner",where:"Hosting design",instruction:"The implemented server build uses Sites, Cloudflare Workers and D1. A conventional VM needs a server runtime and database adapter. Both routes need an approved institutional identity integration before rollout; Imperial SSO is not implemented in this version.",expected:"ICT has selected a supported platform and recorded the integrations, hosting locations and support responsibilities.",help:"The local or SSH demo cannot become a live departmental service simply by opening a public port or assigning a domain.",links:[["Deployment specification","deployment.html"],["Data storage and clearance","data-storage.html"]]},
      {title:"Provision access and Microsoft 365",owner:"ICT operator",where:"Separate pilot environment",instruction:"Map verified identities to the roster and assigned supervisors, use department mode and disable demo role switching. Configure an approved Microsoft 365 sender and server-side credentials if notices are required. Begin with mail disabled and test using authorised test recipients.",expected:"Separate student, supervisor and administrator accounts have only their intended access. No credentials or real roster are included in GitHub Pages.",help:"Repository access, application access and Microsoft 365 permissions are separate. Use the provisioning and mail guides; do not use the demo owner's Site identity for another installation.",links:[["Department-mode provisioning","deployment.html#department-mode"],["Microsoft 365 setup","email-and-sharing.html"]]},
      {title:"Test recovery and accept the pilot",owner:"DoLS and ICT",where:"Restricted pilot environment",instruction:"Test role boundaries, both signing workflows, corrections, concurrency, PDFs, email outcomes, backups and a restoration. Agree retention, support and outage procedures. Record the accepted source revision and unresolved issues.",expected:"The service owner has reviewed the evidence and decided whether the defined pilot may begin.",help:"Progress ticks in this guide are not institutional approval. Use the actual acceptance record and approved data assessment process.",links:[["Acceptance checks","acceptance.html"],["Operating manual",readme]]},
      {title:"Give users one application address",owner:"PGR administrator",where:"Approved departmental communications",instruction:"Provide the actual application URL, sign-in instructions, reporting timetable, privacy notice and support contact. Students and supervisors need a browser and their assigned account; GitHub and local installation are only for operators.",expected:"Users can open their role guide, complete the relevant form and see who must act next.",help:"Request an Imperial domain or subdomain after hosting is confirmed, through the usual Imperial approval process.",links:[["Administrator guide","administrator.html"],["Student guide","student.html"],["Supervisor guide","supervisor.html"]]},
    ],
  },
};
