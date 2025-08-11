// العناصر الأساسية في الصفحة
const voiceGuide = document.getElementById('voice-guide');
const featureCards = {
    readText: document.getElementById('read-text-card'),
    currency: document.getElementById('currency-card'),
    scenes: document.getElementById('scenes-card'),
    colors: document.getElementById('colors-card')
};
const cameraSection = document.getElementById('camera-section');
const activeFeatureTitle = document.getElementById('active-feature-title');
const backBtn = document.getElementById('back-btn');
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const captureBtn = document.getElementById('capture-btn');
const uploadBtn = document.getElementById('upload-btn');
const fileInput = document.getElementById('file-input');
const textResult = document.getElementById('text-result');
const readBtn = document.getElementById('read-btn');
const stopBtn = document.getElementById('stop-btn');
const saveBtn = document.getElementById('save-btn');
const helpBtn = document.getElementById('help-btn');

// متغيرات التطبيق
let currentFeature = null;
let synth = window.speechSynthesis;
let utterance = null;
let model = null;

// تهيئة التطبيق
async function initApp() {
    // الترحيب الصوتي عند تحميل الصفحة
    speakWelcomeMessage();
    
    // تهيئة الكاميرا
    await initCamera();
    
    // تحميل نموذج التعرف على المشاهد (COCO-SSD)
    try {
        model = await cocoSsd.load();
        console.log('Model loaded successfully');
    } catch (err) {
        console.error('Failed to load model:', err);
    }
    
    // إضافة مستمعي الأحداث
    setupEventListeners();
}

// الترحيب الصوتي
function speakWelcomeMessage() {
    const welcomeText = "مرحبًا بكم في تطبيق العين الذكية، رفيقكم الذكي للرؤية بالصوت. يمكنكم اختيار أحد الخدمات التالية: قراءة النصوص، التعرف على العملات، وصف المشاهد، أو التعرف على الألوان. استخدموا مفاتيح الأسهم للتنقل بين الخيارات واضغطوا انتر لتأكيد الاختيار.";
    speakText(welcomeText, true);
}

// تهيئة الكاميرا
async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
    } catch (err) {
        console.error('Error accessing camera:', err);
        speakText("تعذر الوصول إلى الكاميرا. يرجى التأكد من منح الإذن لاستخدام الكاميرا.", true);
    }
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // بطاقات الميزات
    featureCards.readText.addEventListener('click', () => openFeature('قراءة النصوص', 'read'));
    featureCards.currency.addEventListener('click', () => openFeature('التعرف على العملات', 'currency'));
    featureCards.scenes.addEventListener('click', () => openFeature('وصف المشاهد', 'scenes'));
    featureCards.colors.addEventListener('click', () => openFeature('التعرف على الألوان', 'colors'));
    
    // التنقل بلوحة المفاتيح
    document.addEventListener('keydown', handleKeyNavigation);
    
    // أزرار التحكم
    backBtn.addEventListener('click', closeFeature);
    captureBtn.addEventListener('click', captureImage);
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileUpload);
    readBtn.addEventListener('click', readResult);
    stopBtn.addEventListener('click', stopReading);
    saveBtn.addEventListener('click', saveResult);
    helpBtn.addEventListener('click', showHelp);
}

// فتح ميزة محددة
function openFeature(title, feature) {
    currentFeature = feature;
    activeFeatureTitle.textContent = title;
    cameraSection.style.display = 'block';
    
    // إخفاء بطاقات الميزات
    Object.values(featureCards).forEach(card => {
        card.style.display = 'none';
    });
    
    // التوجيه الصوتي
    speakText(`تم فتح خدمة ${title}. يمكنكم الآن التقاط صورة أو رفع صورة من الجهاز.`, true);
}

// إغلاق الميزة الحالية
function closeFeature() {
    currentFeature = null;
    cameraSection.style.display = 'none';
    
    // إظهار بطاقات الميزات
    Object.values(featureCards).forEach(card => {
        card.style.display = 'block';
    });
    
    // إيقاف الكاميرا
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
    }
    
    // إعادة تهيئة الكاميرا
    initCamera();
    
    // التوجيه الصوتي
    speakText("تم العودة إلى القائمة الرئيسية. يمكنكم اختيار خدمة أخرى.", true);
}

// التقاط صورة
function captureImage() {
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    processImage(canvas);
    
    // التوجيه الصوتي
    speakText("تم التقاط الصورة بنجاح، جاري معالجة الصورة.", true);
}

// رفع صورة
function handleFileUpload(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const context = canvas.getContext('2d');
                canvas.width = img.width;
                canvas.height = img.height;
                context.drawImage(img, 0, 0, canvas.width, canvas.height);
                processImage(canvas);
                
                // التوجيه الصوتي
                speakText("تم رفع الصورة بنجاح، جاري معالجة الصورة.", true);
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }
}

// معالجة الصورة حسب الميزة المختارة
async function processImage(imageSource) {
    textResult.textContent = "جاري معالجة الصورة...";
    
    try {
        let resultText = "";
        
        switch(currentFeature) {
            case 'read':
                resultText = await recognizeText(imageSource);
                break;
            case 'currency':
                resultText = await recognizeCurrency(imageSource);
                break;
            case 'scenes':
                resultText = await describeScene(imageSource);
                break;
            case 'colors':
                resultText = await recognizeColors(imageSource);
                break;
            default:
                resultText = "الخدمة غير متوفرة";
        }
        
        textResult.textContent = resultText;
        speakText(resultText, true);
    } catch (err) {
        console.error('Error processing image:', err);
        textResult.textContent = "حدث خطأ أثناء معالجة الصورة. يرجى المحاولة مرة أخرى.";
        speakText("حدث خطأ أثناء معالجة الصورة. يرجى المحاولة مرة أخرى.", true);
    }
}

// التعرف على النصوص
async function recognizeText(imageSource) {
    speakText("جاري التعرف على النص في الصورة...", true);
    
    const { data: { text } } = await Tesseract.recognize(
        imageSource,
        'ara', // اللغة العربية
        {
            logger: m => console.log(m)
        }
    );
    
    return text || "لم يتم التعرف على نص في الصورة.";
}

// التعرف على العملات
async function recognizeCurrency(imageSource) {
    // هذه دالة تجريبية - تحتاج إلى نموذج مدرب على العملات العربية
    speakText("جاري التعرف على العملة في الصورة...", true);
    
    // يمكن استبدال هذا الجزء بنموذج مدرب على العملات
    return "هذه الميزة قيد التطوير. سيتم التعرف على العملات المعدنية والورقية قريبًا.";
}

// وصف المشاهد
async function describeScene(imageSource) {
    speakText("جاري تحليل المشهد في الصورة...", true);
    
    if (!model) {
        return "تعذر تحميل نموذج التعرف على المشاهد. يرجى المحاولة لاحقًا.";
    }
    
    const predictions = await model.detect(imageSource);
    
    if (predictions.length === 0) {
        return "لم يتم التعرف على أي أشياء في الصورة.";
    }
    
    let description = "أنا أرى في الصورة: ";
    predictions.forEach((pred, index) => {
        description += `${pred.class} ${index < predictions.length - 1 ? 'و ' : ''}`;
    });
    
    return description;
}

// التعرف على الألوان
async function recognizeColors(imageSource) {
    speakText("جاري تحليل الألوان في الصورة...", true);
    
    const context = imageSource.getContext('2d');
    const imageData = context.getImageData(0, 0, imageSource.width, imageSource.height);
    const data = imageData.data;
    
    // تحليل الألوان الأساسية في الصورة
    const colorCount = {};
    const totalPixels = imageSource.width * imageSource.height;
    const sampleStep = Math.floor(totalPixels / 1000); // أخذ عينة من البكسل
    
    for (let i = 0; i < data.length; i += 4 * sampleStep) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const color = getColorName(r, g, b);
        
        if (colorCount[color]) {
            colorCount[color]++;
        } else {
            colorCount[color] = 1;
        }
    }
    
    // الحصول على الألوان الرئيسية
    const mainColors = Object.entries(colorCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(item => item[0]);
    
    return `الألوان الرئيسية في الصورة هي: ${mainColors.join(' و ')}`;
}

// تحويل RGB إلى اسم لون
function getColorName(r, g, b) {
    const colors = {
        "أحمر": [255, 0, 0],
        "أخضر": [0, 255, 0],
        "أزرق": [0, 0, 255],
        "أصفر": [255, 255, 0],
        "أبيض": [255, 255, 255],
        "أسود": [0, 0, 0],
        "برتقالي": [255, 165, 0],
        "زهري": [255, 192, 203],
        "بني": [165, 42, 42],
        "رمادي": [128, 128, 128],
        "بنفسجي": [128, 0, 128],
        "تركواز": [64, 224, 208]
    };
    
    let closestColor = "";
    let minDistance = Infinity;
    
    for (const [name, [cr, cg, cb]] of Object.entries(colors)) {
        const distance = Math.sqrt(
            Math.pow(r - cr, 2) + 
            Math.pow(g - cg, 2) + 
            Math.pow(b - cb, 2)
        );
        
        if (distance < minDistance) {
            minDistance = distance;
            closestColor = name;
        }
    }
    
    return closestColor;
}

// قراءة النتيجة صوتيًا
function readResult() {
    if (textResult.textContent.trim()) {
        speakText(textResult.textContent, true);
    } else {
        speakText("لا يوجد نص لقراءته", true);
    }
}

// إيقاف القراءة
function stopReading() {
    if (synth.speaking) {
        synth.cancel();
    }
}

// حفظ النتيجة
function saveResult() {
    if (!textResult.textContent.trim()) {
        speakText("لا يوجد محتوى للحفظ", true);
        return;
    }
    
    const blob = new Blob([textResult.textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'النتيجة.txt';
    a.click();
    
    speakText("تم حفظ النتيجة بنجاح", true);
}

// عرض المساعدة
function showHelp() {
    const helpText = `تعليمات استخدام التطبيق:
    1. اختاروا الخدمة المطلوبة من القائمة الرئيسية
    2. استخدموا زر التقاط صورة أو رفع صورة من الجهاز
    3. التطبيق سيقوم بتحليل الصورة وإعطائكم النتيجة
    4. يمكنكم سماع النتيجة باستخدام زر القراءة
    5. يمكنكم حفظ النتيجة في ملف نصي
    
    اختصارات لوحة المفاتيح:
    - الأسهم للتنقل بين الخيارات
    - انتر لتأكيد الاختيار
    - مسافة لقراءة النتيجة
    - زر الهروب للعودة للقائمة الرئيسية`;
    
    speakText(helpText, true);
}

// التعامل مع التنقل بلوحة المفاتيح
function handleKeyNavigation(e) {
    if (currentFeature) {
        // التنقل في وضع الميزة
        switch(e.key) {
            case 'Escape':
                closeFeature();
                break;
            case ' ':
                readResult();
                break;
        }
    } else {
        // التنقل في القائمة الرئيسية
        const cards = Object.values(featureCards);
        const currentIndex = cards.findIndex(card => card === document.activeElement);
        
        switch(e.key) {
            case 'ArrowUp':
            case 'ArrowRight':
                const nextIndex = (currentIndex + 1) % cards.length;
                cards[nextIndex].focus();
                break;
            case 'ArrowDown':
            case 'ArrowLeft':
                const prevIndex = (currentIndex - 1 + cards.length) % cards.length;
                cards[prevIndex].focus();
                break;
            case 'Enter':
                document.activeElement.click();
                break;
        }
    }
}

// التحدث بالنص
function speakText(text, interrupt = false) {
    if (interrupt && synth.speaking) {
        synth.cancel();
    }
    
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.9;
    
    // البحث عن صوت عربي
    const arabicVoice = synth.getVoices().find(voice => 
        voice.lang.includes('ar') || voice.name.includes('Arabic')
    );
    
    if (arabicVoice) {
        utterance.voice = arabicVoice;
    }
    
    synth.speak(utterance);
}

// تهيئة التطبيق عند تحميل الصفحة
window.addEventListener('load', initApp);