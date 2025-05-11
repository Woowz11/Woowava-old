/* Конвертер анализ кода Woowava в NASM */

const VERSION = "0.0.0";

/* Проверка, полное ли кол-во аргументов */
if(process.argv.length != 4){ error("Пример использования: woowava-to-nasm <input.wwva> <output.asm>"); return; }

/* Входящий файл */
const InputFile  = process.argv[2];
/* Выходящий файл */
const OutputFile = process.argv[3];

console.log("Конвертация Woowava в NASM начата!")
const fs = require("fs");

const Line = "-".repeat(50);

/* Чтение входящего файла */
fs.readFile(InputFile, "utf8", (error, code) => {
	if(error){ E("Произошла ошибка при чтении файла [" + InputFile + "]:", error.message); return; }
	try{
		console.log("Входящий код =>");
		console.log(Line);
		console.log(code);
		console.log(Line);
		
		/* Получение анализа */
		AnalyzedData = ReadAnalyze(code);
		console.log("Полученная ифнормация =>");
		console.log(ArrayToString(AnalyzedData));

		/* Конвертация */
		const Result = Convert();
		
		console.log("Выходящий код =>");
		console.log(Line);
		console.log(Result);
		console.log(Line);
		
		fs.writeFile(OutputFile, Result, (error) => {
			if(error){ E("Произошла ошибка при записи файла [" + OutputFile + "]:", error.message); return; }
		});
	}catch(error){
		E("Произошла ошибка при конвертации Woowava кода в NASM [" + InputFile + "]:", error.message);
		if(error.stack){
			E(error.stack);
		}
	}
});

function E(message){ console.error("\x1b[31m", message, "\x1b[0m"); }

function ArrayToString(array, indent = 0) {
    const tab = "    ".repeat(indent);

    if (array.length === 0) return "[]";

    const flatSimple = array.every(
        el => !Array.isArray(el) || el.length === 0
    );

    if (flatSimple) {
        const inner = array.map(el => {
            if (Array.isArray(el)) {
                return ArrayToString(el, indent + 1);
            } else {
                return typeof el === "string" ? `"${el}"` : el;
            }
        }).join(", ");

        return `[${inner}]`;
    }

    let Result = "[\n";

    for (let i = 0; i < array.length; i++) {
        const value = array[i];
        const line = Array.isArray(value)
            ? ArrayToString(value, indent + 1)
            : typeof value === "string"
                ? `"${value}"`
                : value;

        Result += `${"    ".repeat(indent + 1)}${line}${i < array.length - 1 ? "," : ""}\n`;
    }

    Result += `${tab}]`;
    return Result;
}

/* --------------------------------------------------------------------------------- */

/* Анализированная информация */
let AnalyzedData = [];

function ReadAnalyze(AnalyzedCode){
	const Decoded = Buffer.from(AnalyzedCode, "base64").toString("utf-8");
	return JSON.parse(Decoded);
}

/* --------------------------------------------------------------------------------- */

/* Уже встречался тег <end>? */
let IncludeTagEnd = false;

/* Внутри функции? нужно для обозначения табуляции */
let InsideFunc = 0;

/* Конвертированный код в NASM */
let ResultNASM = "";

function ConvertElement(Obj){
	const Type = Obj[0];
	
	ResultNASM += "\t".repeat(InsideFunc);
		
	if(Type==="NL"){
		ResultNASM += "\n";
	}else if(Type==="A"){
		ResultNASM += Obj[1] + "\n";
	}else if(Type==="C"){
		ResultNASM += "; " + Obj[1] + "\n";
	}else if(Type==="TAG"){
		const Tag = Obj[1];
		if(Tag==="start"){
			ResultNASM += "__start__:\n";
			InsideFunc = 1;
		}else if(Tag==="end"){
			if(!IncludeTagEnd){
				ResultNASM += "jmp __end__\n";
				InsideFunc = 0;
			}else{
				ResultNASM += "__end__:\n";
			}
			IncludeTagEnd = true;
		}
	}else if(Type==="cF"){
		ResultNASM += "call " + Obj[1] + "\n";
	}else if(Type==="iF"){
		ResultNASM += Obj[1] + ":\n";
		InsideFunc = 1;
		for(let i = 0; i < Obj[3].length; i++){
			ConvertElement(Obj[3][i]);
		}
		InsideFunc = 0;
		ResultNASM += "ret\n";
	}else if(Type==="I"){
		ResultNASM += "%include \"" + Obj[1] + "\"\n";
	}else{
		ResultNASM += "; !!!WIP!!! Type [" + Type + "]\n";
	}
}

function Convert(){
	ResultNASM = "; Converted from Woowava-to-nasm " + VERSION + "\n";
	
	for(let i = 0; i < AnalyzedData.length; i++){
		ConvertElement(AnalyzedData[i]);
	}
	
	if(ResultNASM.endsWith("\n")){ ResultNASM = ResultNASM.slice(0,-1); }
	
	return ResultNASM;
}