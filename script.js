  const STATUSES = ["Applied", "Interview", "Selected", "Rejected"];
  const $ = (id) => document.getElementById(id);

  // Saved data browser se load karo
  let jobs = [];
  try { jobs = JSON.parse(localStorage.getItem("jobs")) || []; } catch (e) {}

  function save() {
    try { localStorage.setItem("jobs", JSON.stringify(jobs)); } catch (e) {}
  }

  // Dropdown banane ka function
  function makeOption(value) {
    const option = document.createElement("option");
    option.textContent = value;
    return option;
  }
  STATUSES.forEach((s) => $("filter").append(makeOption(s)));

  let editing = null; // jo application edit ho rahi hai

  // Progress chart: har status kitne percent hai
  function drawChart() {
    $("chart").innerHTML = STATUSES.map((s) => {
      const count = jobs.filter((j) => j.status === s).length;
      const percent = jobs.length ? Math.round((count / jobs.length) * 100) : 0;
      return `<div class="row"><span>${s}</span><div class="track"><div class="bar" style="width:${percent}%"></div></div>${percent}%</div>`;
    }).join("");
  }

  // Screen update karo
  function render() {
    // Har status ki ginti
    $("stats").innerHTML = STATUSES.map((s) =>
      `<div><b>${jobs.filter((j) => j.status === s).length}</b>${s}</div>`
    ).join("");

    drawChart();

    // Search aur filter
    const query = $("search").value.toLowerCase();
    const filter = $("filter").value;
    const shown = jobs.filter((j) =>
      (j.company + " " + j.role).toLowerCase().includes(query) &&
      (filter === "All" || j.status === filter)
    );

    if ($("sort").value === "name") shown.sort((a, b) => a.company.localeCompare(b.company));

    $("list").innerHTML = shown.length ? "" : "<p>Koi application nahi mili.</p>";

    shown.forEach((job) => {
      const card = document.createElement("div");
      card.className = "card";

      const info = document.createElement("p");
      const name = document.createElement("b");
      name.textContent = job.company;
      const detail = document.createElement("small");
      detail.textContent = `${job.role} | ${job.date}`;
      info.append(name, document.createElement("br"), detail);
      const extra = [job.interview && `Interview: ${job.interview}`, job.notes].filter(Boolean).join(" | ");
      if (extra) {
        const more = document.createElement("small");
        more.textContent = extra;
        info.append(document.createElement("br"), more);
      }

      const edit = document.createElement("button");
      edit.textContent = "Edit";
      edit.onclick = () => {
        editing = job;
        ["company", "role", "interview", "notes"].forEach((id) => ($(id).value = job[id] || ""));
        $("submit").textContent = "Save";
        scrollTo(0, 0);
      };

      const status = document.createElement("select");
      STATUSES.forEach((s) => status.append(makeOption(s)));
      status.value = job.status;
      status.onchange = () => { job.status = status.value; save(); render(); };

      const del = document.createElement("button");
      del.textContent = "Delete";
      del.onclick = () => {
        if (!confirm("Delete karna hai?")) return;
        jobs = jobs.filter((j) => j !== job);
        if (editing === job) {
          editing = null;
          $("form").reset();
          $("submit").textContent = "Add";
        }
        save();
        render();
      };

      card.append(info, status, edit, del);
      $("list").append(card);
    });
  }

  // Nayi application add karo
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const company = $("company").value.trim();
    const role = $("role").value.trim();
    if (!company || !role) return;
    const data = { company, role, interview: $("interview").value, notes: $("notes").value.trim() };
    if (editing) Object.assign(editing, data);
    else jobs.unshift({ ...data, status: "Applied", date: new Date().toLocaleDateString("en-IN") });
    editing = null;
    $("submit").textContent = "Add";
    save();
    $("form").reset();
    render();
  };

  $("search").oninput = render;
  $("filter").onchange = render;
  $("sort").onchange = render;

  // Dark mode
  $("theme").onclick = () => {
    const dark = document.body.classList.toggle("dark");
    $("theme").textContent = dark ? "Light mode" : "Dark mode";
  };

  // Data ko CSV (Excel) file mein download karo
  $("export").onclick = () => {
    const keys = ["company", "role", "status", "date", "interview", "notes"];
    // Quotes aur formula wale characters ko safe banao
    const clean = (v) => `"${String(v || "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [keys.join(","), ...jobs.map((j) => keys.map((k) => clean(j[k])).join(","))];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    link.download = "applications.csv";
    link.click();
  };
  render();
