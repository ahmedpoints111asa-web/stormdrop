# StormDrop v3 — جزيرة القلب الثلجي

Battle royale ويب أصلية بمحرك **Babylon.js 9.4**، جزيرة قطبية ضبابية
وقبة قلب متوهجة بروح بصرية مستوحاة من Igloo دون نسخ أصوله.

## التشغيل
```bash
node server.js   # http://localhost:3000
```

## المودات والصعوبة
- المودات: Battle Royale · Team Rumble · Zero Build · Night Ops
- الصعوبة قبل اللعب: **سهل (افتراضي)** · متوسط · صعب · كابوس — تُحفظ،
  وتغيّر رد فعل البوتات ودقتها وضررها وصحتها وعددها وسرعة العاصفة،
  مع حماية بداية لا يُقتل فيها اللاعب فورًا.

## التحكم
- لابتوب: WASD والأسهم (يمين/شمال = حركة جانبية)، ماوس تصويب،
  كليك يمين ADS، Shift جري، Space قفز، R تعمير، 1-4 أسلحة،
  Q جدار، V رامب، F/E التقاط، Z علاج، X درع.
- فون عمودي: joystick، سحب للنظر، FIRE/AIM/JUMP/RLD/PICK/BUILD/SWAP.

## التقنية
Babylon.js محلي بلا CDN: PBR + HDRI environment، ظلال PCF،
DefaultRenderingPipeline على High/Ultra (Bloom + FXAA + vignette + SSAO)،
شخصية مشغّلة واقعية CC0 بقبضة يدين IK عددية وتصويب من الكتف،
نظام احتماء باليستي (الطوب/الأشجار/الصخور/المباني/السيارات توقف الرصاص)،
thin-instanced nature، particles، animation blending،
hitscan من الكاميرا، بوتات FSM (perceive→decide→steer)، جودة
Low/Medium/High/Ultra. الأصول CC0 موثقة في ASSETS.md.
