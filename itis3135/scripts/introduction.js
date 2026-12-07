/* The form uses the existing Introduction markup as its result template. */
(function () {
    const form = document.querySelector("#introduction-form");
    const currentMain = form.closest("main");
    const courseList = document.querySelector("#courses");
    const courseTemplate = document.querySelector("#course-template");
    const message = document.querySelector("#form-message");
    const addButton = document.querySelector("#add-course");
    const exportOutput = document.querySelector("#export-output");
    const exportCode = document.querySelector("#export-code");
    const exportLabel = document.querySelector("#export-label");
    let exportRequest = 0;
    const initialCourses = Array.from(courseList.children, (row) => row.cloneNode(true));
    const backgroundFields = [
        "personalBackground", "professionalBackground", "academicBackground", "backgroundInSubject",
        "primaryWorkComputer", "primaryWorkLocation", "alternateComputerLocation"
    ];
    const profileLabels = ["CLT Web", "GitHub.io", "GitHub", "freeCodeCamp", "Codecademy", "LinkedIn"];

    function readData() {
        const values = new FormData(form);
        const get = (key) => String(values.get(key) || "").trim();
        const personalInfo = Object.fromEntries(
            ["statement", ...backgroundFields].map((key) => [key, get(key)])
        );
        const courses = Array.from(courseList.children, (row) => Object.fromEntries(
            Array.from(row.querySelectorAll("input, textarea"), (field) => [field.name, field.value.trim()])
        ));
        return {
            firstName: get("firstName"), middleName: get("middleName"), nickname: get("nickname"),
            lastName: get("lastName"), acknowledgment: get("acknowledgment"),
            acknowledgmentDate: get("acknowledgmentDate"), prettyNameDivider: get("prettyNameDivider"),
            adjectives: get("adjectives"), animal: get("animal"),
            img: form.elements.namedItem("img").files[0] || "images/himmat-grewal.jpeg",
            pictureAlt: get("pictureAlt"), caption: get("caption"), personalInfo, courses,
            quote: get("quote"), quoteAuthor: get("quoteAuthor"), funnyItem: get("funnyItem"),
            somethingToShare: get("somethingToShare"),
            footerLinks: profileLabels.map((label, i) => ({ label, url: get("profile" + i) }))
        };
    }

    const defaults = readData();

    function numberCourses() {
        Array.from(courseList.children).forEach((row, index) => {
            row.querySelector("legend").textContent = "Course " + (index + 1);
            row.querySelector("button").setAttribute("aria-label", "Remove course " + (index + 1));
        });
    }

    function addCourse(focus) {
        const row = courseTemplate.content.firstElementChild.cloneNode(true);
        courseList.append(row);
        numberCourses();
        if (focus) row.querySelector("input").focus();
    }

    function appendDetail(list, label, value) {
        const item = document.createElement("li");
        const name = document.createElement("strong");
        name.textContent = label;
        item.append(name, " " + value);
        list.append(item);
    }

    function renderCourses(list, courses) {
        list.replaceChildren(...courses.map((course) => {
            const item = document.createElement("li");
            const title = document.createElement("strong");
            const name = course.department + " " + course.courseNumber + " - " + course.courseTitle;
            if (course.department.toUpperCase() === "ITIS" && course.courseNumber === "3135") {
                const link = document.createElement("a");
                link.href = "contract.html";
                link.textContent = name;
                title.append(link, ":");
            } else {
                title.textContent = name + ":";
            }
            item.append(title, " " + course.reasonForTaking);
            return item;
        }));
    }

    function applyProfileLinks(root, links) {
        const nav = root.querySelector('footer nav[aria-label="My websites and profiles"]');
        if (!nav) return false;
        for (const anchor of nav.querySelectorAll("a")) {
            const profile = links.find((link) => link.label === anchor.textContent.trim());
            if (!profile) continue;
            if (/^https?:[/][/]/i.test(profile.url)) anchor.href = profile.url;
            else anchor.removeAttribute("href");
        }
        return true;
    }

    function updateFooter(links) {
        const apply = () => {
            return applyProfileLinks(document, links);
        };
        if (apply()) return;
        const observer = new MutationObserver(() => {
            if (apply()) observer.disconnect();
        });
        observer.observe(document.body, { childList: true });
    }

    function renderEdits(main, data) {
        const displayName = [data.firstName, data.middleName, data.nickname ? '“' + data.nickname + '”' : "", data.lastName]
            .filter(Boolean).join(" ");
        const heading = main.querySelector("h6");
        heading.textContent = [displayName, data.prettyNameDivider, data.adjectives + " " + data.animal].join(" ");
        if (data.acknowledgment !== defaults.acknowledgment || data.acknowledgmentDate !== defaults.acknowledgmentDate) {
            const acknowledgment = document.createElement("p");
            const dateValue = new Date(data.acknowledgmentDate);
            acknowledgment.append(data.acknowledgment);
            if (!Number.isNaN(dateValue.getTime())) {
                const date = document.createElement("time");
                date.dateTime = data.acknowledgmentDate;
                date.textContent = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" })
                    .format(dateValue);
                acknowledgment.append(" ", date);
            } else if (data.acknowledgmentDate) {
                acknowledgment.append(" " + data.acknowledgmentDate);
            }
            heading.after(acknowledgment);
        }
        const photo = main.querySelector("figure img");
        if (data.img !== defaults.img) {
            photo.src = typeof data.img === "string" ? data.img : URL.createObjectURL(data.img);
            photo.removeAttribute("width");
            photo.removeAttribute("height");
        }
        photo.alt = data.pictureAlt;
        main.querySelector("figcaption").textContent = data.caption;
        const figure = main.querySelector("figure");
        figure.nextElementSibling.textContent = data.personalInfo.statement;

        const list = main.querySelector("ul");
        backgroundFields.forEach((key, index) => {
            const item = list.children[index];
            item.replaceChildren(item.querySelector("strong"), " " + data.personalInfo[key]);
        });
        renderCourses(list.querySelector("ol"), data.courses);
        list.lastElementChild.remove();
        if (data.funnyItem) appendDetail(list, "Funny Thing:", data.funnyItem);
        if (data.somethingToShare) appendDetail(list, "Something to Remember Me By:", data.somethingToShare);

        const quote = main.querySelector("blockquote");
        if (data.quote !== defaults.quote || data.quoteAuthor !== defaults.quoteAuthor) quote.removeAttribute("cite");
        quote.firstElementChild.textContent = data.quote;
        quote.lastElementChild.textContent = "- " + data.quoteAuthor;
    }

    async function loadMarkup(path) {
        const response = await fetch(path);
        if (!response.ok) throw new Error("Page markup unavailable.");
        return new DOMParser().parseFromString(await response.text(), "text/html");
    }

    async function buildIntroduction(data) {
        const source = await loadMarkup("introduction.html");
        source.title = document.title;
        const main = source.querySelector("main");
        main.querySelector("h2").textContent = "Introduction Form";
        if (JSON.stringify(data) !== JSON.stringify(defaults)) renderEdits(main, data);
        return source;
    }

    async function exportHtml(data) {
        const [source, header, footer] = await Promise.all([
            buildIntroduction(data), loadMarkup("components/header.html"), loadMarkup("components/footer.html")
        ]);
        source.querySelector('[data-include="components/header.html"]').replaceWith(header.querySelector("header"));
        source.querySelector('[data-include="components/footer.html"]').replaceWith(footer.querySelector("footer"));
        applyProfileLinks(source, data.footerLinks);
        source.querySelectorAll("script").forEach((script) => script.remove());
        const base = source.createElement("base");
        base.href = new URL(".", window.location.href).href;
        source.head.prepend(base);
        return "<!DOCTYPE html>\n" + source.documentElement.outerHTML;
    }

    function exportXml(data) {
        const entryNames = { courses: "course", footerLinks: "link" };
        function element(name, value, depth) {
            const indent = "  ".repeat(depth);
            const start = indent + "<" + name + ">";
            const end = "</" + name + ">";
            if (Array.isArray(value)) {
                return [start, ...value.map((item) => element(entryNames[name], item, depth + 1)), indent + end].join("\n");
            }
            if (typeof value === "object") {
                const children = Object.entries(value).map(([key, item]) => element(key, item, depth + 1));
                return [start, ...children, indent + end].join("\n");
            }
            const validText = Array.from(value).filter((character) => {
                const code = character.codePointAt(0);
                return code === 9 || code === 10 || code === 13 ||
                    (code >= 32 && code <= 0xD7FF) || (code >= 0xE000 && code <= 0xFFFD) || code >= 0x10000;
            }).join("");
            const escaped = validText
                .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            return start + escaped + end;
        }
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + element("introduction", data, 0);
    }

    function readPhoto(file) {
        return new Promise((resolve, reject) => {
            if (!file.type.startsWith("image/")) {
                reject(new Error("Choose an image to include in the export."));
                return;
            }
            const reader = new FileReader();
            reader.addEventListener("load", () => resolve(reader.result));
            reader.addEventListener("error", () => reject(new Error("The selected image could not be read.")));
            reader.readAsDataURL(file);
        });
    }

    function clearExport() {
        exportRequest += 1;
        exportOutput.hidden = true;
        exportCode.value = "";
    }

    form.addEventListener("click", async (event) => {
        const button = event.target.closest("[data-export]");
        if (!button) return;
        const request = ++exportRequest;
        const format = button.dataset.export;
        const data = readData();
        exportOutput.hidden = true;
        try {
            if (typeof data.img !== "string") data.img = await readPhoto(data.img);
            const code = format === "html" ? await exportHtml(data) :
                (format === "json" ? JSON.stringify(data, null, 2) : exportXml(data));
            if (request !== exportRequest) return;
            exportLabel.textContent = "Generated " + format.toUpperCase();
            exportCode.value = code;
            exportOutput.hidden = false;
            exportCode.focus();
            message.textContent = "";
        } catch (error) {
            if (request === exportRequest) message.textContent = error.message;
        }
    });

    addButton.addEventListener("click", () => addCourse(true));
    courseList.addEventListener("click", (event) => {
        const button = event.target.closest("[data-remove-course]");
        if (!button) return;
        const row = button.closest("fieldset");
        const neighbor = row.nextElementSibling || row.previousElementSibling;
        row.remove();
        numberCourses();
        (neighbor ? neighbor.querySelector("button") : addButton).focus();
    });

    form.addEventListener("input", (event) => {
        event.target.setCustomValidity("");
        message.textContent = "";
    });

    form.addEventListener("reset", () => {
        clearExport();
        courseList.replaceChildren(...initialCourses.map((row) => row.cloneNode(true)));
        form.querySelectorAll("input, textarea").forEach((field) => field.setCustomValidity(""));
        message.textContent = "Default values restored.";
        numberCourses();
    });

    document.querySelector("#clear-form").addEventListener("click", () => {
        clearExport();
        courseList.replaceChildren();
        addCourse(false);
        form.querySelectorAll("input, textarea").forEach((field) => {
            field.value = "";
            field.setCustomValidity("");
        });
        message.textContent = "Form cleared.";
        form.elements.namedItem("firstName").focus();
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        for (const field of form.querySelectorAll("[required]")) {
            const value = field.value.trim();
            const error = !value ? "Fill in this field." :
                (field.type === "url" && !/^https?:[/][/]/i.test(value) ? "Enter an HTTP or HTTPS URL." : "");
            field.setCustomValidity(error);
        }
        if (!form.reportValidity()) return;
        const dateField = form.elements.namedItem("acknowledgmentDate");
        const date = new Date(dateField.value + "T00:00:00Z");
        if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateField.value) {
            dateField.setCustomValidity("Enter a valid date in YYYY-MM-DD format.");
            dateField.reportValidity();
            return;
        }
        if (!courseList.childElementCount) {
            message.textContent = "Add at least one course.";
            addButton.focus();
            return;
        }
        const data = readData();
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        try {
            if (typeof data.img !== "string") {
                const candidate = new Image();
                const url = URL.createObjectURL(data.img);
                try {
                    candidate.src = url;
                    await candidate.decode();
                } catch (imageError) {
                    form.elements.namedItem("img").setCustomValidity("Choose an image your browser can display.");
                    form.elements.namedItem("img").reportValidity();
                    return;
                } finally {
                    URL.revokeObjectURL(url);
                }
            }
            const source = await buildIntroduction(data);
            const result = document.importNode(source.querySelector("main"), true);
            const heading = result.querySelector("h2");
            updateFooter(data.footerLinks);
            clearExport();
            currentMain.replaceWith(result);
            document.querySelector("#restart-introduction").hidden = false;
            heading.tabIndex = -1;
            heading.focus();
        } catch (error) {
            message.textContent = "The introduction could not load. Try submitting again.";
            console.error(error);
        } finally {
            submit.disabled = false;
        }
    });

    numberCourses();
}());
