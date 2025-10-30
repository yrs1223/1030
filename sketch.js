// 全域變數
let quizTable;             
let questions = [];        
let currentQuestionIndex = 0; 
let score = 0;             
let quizState = 'loading'; 
let optionsButtons = [];   
let questionTitleElement;  
let animationType = 'praise'; 
let particles = [];        
let restartButton; // 新增重新開始按鈕變數

// 固定的比例參數 (用於計算相對大小)
const MIN_CANVAS_WIDTH = 500;
const MIN_CANVAS_HEIGHT = 400;

// 動態調整後的尺寸
let currentButtonWidth = 300;
let currentQuestionWidth = 700;
let currentFontSize = 18;
let currentTitleFontSize = 24;

// --- 階段 1: 載入資料 ---
function preload() {
  quizTable = loadTable('quiz.csv', 'csv', 'header');
}

function setup() {
  // 讓畫布初始大小等於瀏覽器視窗大小，並附加到 body
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent(document.body);
  
  if (quizTable && quizTable.getRowCount() > 0) {
    for (let r = 0; r < quizTable.getRowCount(); r++) {
      let row = quizTable.getRow(r);
      questions.push({
        text: row.getString('question'),
        options: [
          row.getString('optionA'),
          row.getString('optionB'),
          row.getString('optionC')
        ],
        correct: int(row.getString('correctAnswer')) 
      });
    }
    quizState = 'quiz'; 
    adjustLayout(); 
    displayQuestion();
  } else {
    quizState = 'error';
    console.error("CSV 檔案載入失敗或為空。");
  }
  
  rectMode(CENTER); 
}

// --- 階段 2: 繪製主循環與響應式處理 ---

function draw() {
  background(40, 44, 52); 
  
  switch (quizState) {
    case 'loading':
      drawLoading();
      break;
    case 'quiz':
      // 繪製非 HTML 元素
      break;
    case 'result':
      drawResultAnimation();
      break;
    case 'error':
      drawError();
      break;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  
  adjustLayout();
  
  // 重新顯示當前問題或結果畫面
  if (quizState === 'quiz') {
    displayQuestion();
  } else if (quizState === 'result') {
    // 如果在結果畫面，需要重新定位按鈕
    if (restartButton) {
      // 重新計算按鈕位置並更新
      let btnX = width / 2 - restartButton.width / 2;
      let btnY = height * 0.7; // 畫布下部
      restartButton.position(btnX, btnY);
    }
  }
}

function adjustLayout() {
    let scaleFactor = map(width, MIN_CANVAS_WIDTH, 1200, 0.8, 1.2, true);

    currentButtonWidth = 300 * scaleFactor;
    currentQuestionWidth = 700 * scaleFactor;
    currentFontSize = round(18 * scaleFactor);
    currentTitleFontSize = round(24 * scaleFactor);

    currentButtonWidth = constrain(currentButtonWidth, 250, 450);
}

// --- 選項隨機化函式 ---

function shuffleArray(array) {
  let currentIndex = array.length, randomIndex;

  while (currentIndex !== 0) {
    randomIndex = floor(random(currentIndex));
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]
    ];
  }

  return array;
}


// 顯示題目和選項 (響應式置中與選項隨機化)
function displayQuestion() {
  // 確保在顯示問題時，移除結果按鈕
  if (restartButton) restartButton.remove();
  
  if (questionTitleElement) questionTitleElement.remove();
  for (let btn of optionsButtons) {
    btn.remove();
  }
  optionsButtons = [];

  if (currentQuestionIndex < questions.length) {
    let q = questions[currentQuestionIndex];
    
    // 隨機化選項
    let optionsWithIndex = q.options.map((text, index) => ({
      text: text,
      originalIndex: index + 1 // 儲存原始答案序號 (1, 2, 3)
    }));
    optionsWithIndex = shuffleArray(optionsWithIndex);
    
    // 計算佈局參數
    let buttonHeightWithSpacing = currentFontSize * 3.5; 
    let totalOptionsHeight = optionsWithIndex.length * buttonHeightWithSpacing;
    let totalContentHeight = currentTitleFontSize * 2 + totalOptionsHeight + 20;
    
    let centerX = width / 2;
    let buttonX = centerX - currentButtonWidth / 2;
    let titleX = centerX - currentQuestionWidth / 2;
    
    let topOffset = (height - totalContentHeight) / 2;
    let titleY = topOffset; 
    let startY = titleY + currentTitleFontSize * 2 + 10; 

    // --- 問題標題定位與樣式 ---
    questionTitleElement = createElement('h3', `Q.${currentQuestionIndex + 1}: ${q.text}`);
    questionTitleElement.position(titleX, titleY); 
    questionTitleElement.style('width', currentQuestionWidth + 'px');
    questionTitleElement.style('text-align', 'center');
    questionTitleElement.style('font-size', currentTitleFontSize + 'px'); 

    // --- 選項按鈕定位與樣式 ---
    let yPos = startY;
    
    optionsWithIndex.forEach((optionData) => {
      let btn = createButton(optionData.text);
      
      btn.position(buttonX, yPos); 
      btn.style('width', currentButtonWidth + 'px'); 
      btn.style('font-size', currentFontSize + 'px'); 
      btn.style('padding', (currentFontSize * 0.6) + 'px 20px'); 
      
      btn.style('cursor', 'pointer'); 
      btn.attribute('data-answer-index', optionData.originalIndex); 
      
      // 添加滑鼠懸停特效邏輯 (保留預設游標)
      btn.mouseOver(() => {
        if (!btn.attribute('disabled')) {
            btn.style('background-color', '#009688'); 
            btn.style('color', '#fff');
            btn.style('transform', 'scale(1.05)'); 
            btn.style('box-shadow', '0 0 10px #009688');
        }
      });
      btn.mouseOut(() => {
        if (!btn.attribute('disabled')) { 
            btn.style('background-color', '#E0F2F1');
            btn.style('color', '#333');
            btn.style('transform', 'scale(1)');
            btn.style('box-shadow', '2px 2px 5px rgba(0, 0, 0, 0.1)');
        }
      });
      
      btn.mousePressed(() => checkAnswer(optionData.originalIndex, btn));
      optionsButtons.push(btn);
      
      yPos += buttonHeightWithSpacing; 
    });
  } else {
    calculateResult();
  }
}

// 檢查答案與視覺回饋 (不變)
function checkAnswer(selectedOriginalIndex, buttonElement) {
  for (let btn of optionsButtons) {
    btn.attribute('disabled', '');
  }
  
  let q = questions[currentQuestionIndex];
  
  if (selectedOriginalIndex === q.correct) {
    score++;
    buttonElement.style('background-color', '#4CAF50'); 
    buttonElement.style('color', '#fff');
  } else {
    buttonElement.style('background-color', '#F44336'); 
    buttonElement.style('color', '#fff');
    
    let correctButton = optionsButtons.find(
        btn => int(btn.attribute('data-answer-index')) === q.correct
    );
    if (correctButton) {
        correctButton.style('background-color', '#FFEB3B'); 
        correctButton.style('color', '#333'); 
    }
  }
  
  setTimeout(() => {
    currentQuestionIndex++;
    displayQuestion();
  }, 1500); 
}

// 計算並顯示最終結果 (加入重新開始按鈕)
function calculateResult() {
  if (questionTitleElement) questionTitleElement.remove();
  for (let btn of optionsButtons) {
    btn.remove();
  }
  
  let percentage = (score / questions.length) * 100;
  
  if (percentage >= 80) {
    resultMessage = "🎉 恭喜！你表現太棒了！ 🎉";
    animationType = 'praise'; 
  } else if (percentage >= 60) {
    resultMessage = "👍 幹得好！繼續保持！ 👍";
    animationType = 'encourage'; 
  } else {
    resultMessage = "💪 沒關係！再接再厲！ 💪";
    animationType = 'tryagain'; 
  }
  
  quizState = 'result';
  
  // *** 新增: 創建重新開始按鈕 ***
  restartButton = createButton('點擊重新開始');
  
  // 使用當前動態計算的按鈕寬度
  restartButton.style('width', currentButtonWidth + 'px');
  restartButton.style('font-size', (currentFontSize + 4) + 'px'); // 讓按鈕字體大一點
  restartButton.style('background-color', '#00B8D4'); // 藍色強調
  restartButton.style('color', '#fff');
  restartButton.style('border', 'none');
  restartButton.style('cursor', 'pointer'); 
  
  // 定位在畫布下部中央
  let btnX = width / 2 - currentButtonWidth / 2;
  let btnY = height * 0.7; // 畫布下方 70% 處
  restartButton.position(btnX, btnY);
  
  // 設置點擊事件
  restartButton.mousePressed(restartQuiz);
}

/**
 * 重新開始測驗的邏輯
 */
function restartQuiz() {
    // 1. 重置所有變數
    currentQuestionIndex = 0;
    score = 0;
    particles = [];
    quizState = 'quiz';
    
    // 2. 移除重新開始按鈕
    if (restartButton) {
        restartButton.remove();
        restartButton = null;
    }
    
    // 3. 顯示第一個問題
    displayQuestion();
}


// 繪製結果動畫 (不變)
function drawResultAnimation() {
  textAlign(CENTER, CENTER);
  fill(255);
  textSize(48);
  text(`總分：${score} / ${questions.length}`, width / 2, height / 3);
  
  textSize(32);
  fill(200);
  text(resultMessage, width / 2, height / 2);
  
  if (frameCount % 3 === 0) { 
    if (animationType === 'praise') {
      let col = color(random(255), random(255), random(255), 255);
      particles.push(new Particle(width / 2, height, col, random(-8, -4), 'rect'));
    } else if (animationType === 'encourage') {
      let col = color(255, 200, 0, 150);
      particles.push(new Particle(width / 2 + random(-100, 100), height, col, random(-2, -1), 'ellipse'));
    } else {
      let col = color(100, 200, 255, 200);
      particles.push(new Particle(random(width), random(height), col, 0.5, 'star'));
    }
  }
  
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].display();
    if (particles[i].isFinished()) {
      particles.splice(i, 1); 
    }
  }
}

// 粒子類別 (Particle Class) (不變)
class Particle {
  constructor(x, y, col, speedY, shape) {
    this.x = x + random(-30, 30);
    this.y = y;
    this.color = col;
    this.vx = random(-2, 2);
    this.vy = speedY;
    this.alpha = 255;
    this.size = random(8, 20);
    this.shape = shape;
    this.gravity = 0.1; 
  }

  update() {
    if (this.shape === 'rect') {
        this.vy += this.gravity;
    }
    
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= 3; 
  }

  display() {
    noStroke();
    this.color.setAlpha(this.alpha);
    fill(this.color);
    
    if (this.shape === 'rect') {
        push();
        translate(this.x, this.y);
        rotate(frameCount * 0.1); 
        rect(0, 0, this.size, this.size / 2);
        pop();
    } else if (this.shape === 'ellipse') {
        ellipse(this.x, this.y, this.size);
    } else if (this.shape === 'star') {
        ellipse(this.x, this.y, this.size * 0.5);
    }
  }

  isFinished() {
    return this.alpha < 0; 
  }
}

// 載入畫面 (不變)
function drawLoading() {
  textAlign(CENTER, CENTER);
  textSize(32);
  fill(255);
  text("載入題庫中...", width / 2, height / 2);
}

// 錯誤畫面 (不變)
function drawError() {
  textAlign(CENTER, CENTER);
  textSize(32);
  fill(255, 100, 100);
  text("錯誤: 無法載入題庫，請檢查 'quiz.csv' 檔案。", width / 2, height / 2);
}