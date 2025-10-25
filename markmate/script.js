let studentText = '';
let schemeText = '';

// 🔍 OCR Scan
function scanImage() {
  const file = document.getElementById('imageInput').files[0];
  if (!file) return alert("Please upload an image first.");

  document.getElementById('loading').style.display = 'block';

  Tesseract.recognize(file, 'eng')
    .then(({ data: { text } }) => {
      document.getElementById('output').textContent = text;
      studentText = text;
      if (schemeText) autoMark(studentText, schemeText);
    })
    .catch(err => {
      console.error(err);
      alert("Failed to scan image.");
    })
    .finally(() => {
      document.getElementById('loading').style.display = 'none';
    });
}

// 📄 PDF Upload
document.getElementById('pdfInput').addEventListener('change', function () {
  const file = this.files[0];
  if (!file) return;

  document.getElementById('pdfName').textContent = `Selected: ${file.name}`;

  const reader = new FileReader();
  reader.onload = function () {
    const typedarray = new Uint8Array(this.result);

    pdfjsLib.getDocument(typedarray).promise.then(function (pdf) {
      let textContent = '';
      const maxPages = pdf.numPages;

      const loadPage = pageNum => {
        pdf.getPage(pageNum).then(function (page) {
          page.getTextContent().then(function (text) {
            text.items.forEach(item => {
              textContent += item.str + ' ';
            });

            if (pageNum < maxPages) {
              loadPage(pageNum + 1);
            } else {
              document.getElementById('pdfOutput').textContent = textContent;
              schemeText = textContent;
              if (studentText) autoMark(studentText, schemeText);
            }
          });
        });
      };

      loadPage(1);
    });
  };

  reader.readAsArrayBuffer(file);
});

// 🧠 Auto-Marking with AI Feedback
function autoMark(studentText, schemeText) {
  const normalizedText = schemeText.replace(/\s+/g, ' ').trim();
  const qaRegex = /question\s*\d+[:\-]?\s*(.*?)\s*answer\s*[:\-]?\s*(.*?)(?=question\s*\d+[:\-]?|$)/gi;
  const schemeAnswers = [];
  let match;

  while ((match = qaRegex.exec(normalizedText)) !== null) {
    const answer = match[2].trim();
    schemeAnswers.push(answer);
  }

  const studentAnswers = [];
  const studentLines = studentText.split(/\n|\r/).map(line => line.trim());

  for (let i = 0; i < studentLines.length; i++) {
    const match = studentLines[i].match(/^(\d+)[\.\)]\s*(.+)/);
    if (match) {
      studentAnswers[parseInt(match[1], 10) - 1] = match[2].trim();
    }
  }

  let score = 0;
  let feedbackHTML = `<h3>Marking Feedback</h3>`;

  schemeAnswers.forEach((correct, index) => {
    const student = studentAnswers[index] || '';
    const match = correct.split(' ').filter(word => student.includes(word)).length;
    const total = correct.split(' ').length;
    const accuracy = Math.round((match / total) * 100);
    const isCorrect = accuracy >= 50;

    score += isCorrect ? 1 : 0;

    const feedbackText = generateFeedbackExplanation(student, correct, accuracy);

    feedbackHTML += `
      <div class="feedback-card">
        <div class="question-label">Q${index + 1}</div>
        <div class="badge ${isCorrect ? 'correct' : 'incorrect'}">
          ${accuracy}% → ${isCorrect ? '✔️ Correct' : '❌ Needs improvement'}
        </div>
        <div class="feedback-text">${feedbackText}</div>
      </div>
    `;
  });

  feedbackHTML += `<div class="total-score">Total Score: ${score} / ${schemeAnswers.length}</div>`;
  document.getElementById('feedbackBox').innerHTML = `<div class="feedback-container">${feedbackHTML}</div>`;
}

// 💬 AI-style feedback generator
function generateFeedbackExplanation(studentAnswer, correctAnswer, accuracy) {
  if (!studentAnswer) return "No answer provided.";
  if (accuracy >= 80) return "Great job! Your answer closely matches the expected response.";
  if (accuracy >= 50) return "Your answer captures some key ideas, but could be more complete.";
  return "Your answer needs improvement. Try to include concepts like: " + extractKeywords(correctAnswer);
}

function extractKeywords(text) {
  const words = text.split(' ').filter(w => w.length > 4);
  return words.slice(0, 3).join(', ') + "...";
}

// 📁 File name display
document.getElementById('imageInput').addEventListener('change', function () {
  document.getElementById('imageName').textContent = `Selected: ${this.files[0]?.name || ''}`;
});

document.getElementById('pdfInput').addEventListener('change', function () {
  document.getElementById('pdfName').textContent = `Selected: ${this.files[0]?.name || ''}`;
});

// 🌗 Dark Mode Toggle
const themeSwitch = document.getElementById('themeSwitch');
const currentTheme = localStorage.getItem('theme');

if (currentTheme === 'dark') {
  document.body.classList.add('dark');
  themeSwitch.checked = true;
}

themeSwitch.addEventListener('change', function () {
  if (this.checked) {
    document.body.classList.add('dark');
    localStorage.setItem('theme', 'dark');
  } else {
    document.body.classList.remove('dark');
    localStorage.setItem('theme', 'light');
  }
});
