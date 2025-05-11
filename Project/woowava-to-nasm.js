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
		const Data = ReadAnalyze(code);
		InfoData     = Data[0];
		AnalyzedData = Data[1];
		console.log("Полученная информация =>");
		console.log(ArrayToString([InfoData, AnalyzedData]));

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

function ArrayToString(data, indent = 0) {
	function ObjectToString(obj, indent = 0) {
		const tab = "    ".repeat(indent);

		if (Object.keys(obj).length === 0) return "{}";

		let Result = "{\n";

		const keys = Object.keys(obj);
		for (let i = 0; i < keys.length; i++) {
			const key = keys[i];
			const value = obj[key];
			const line = value instanceof Object
				? Array.isArray(value)
					? ArrayToString(value, indent + 1)
					: ObjectToString(value, indent + 1)
				: typeof value === "string"
					? `"${value}"`
					: value;

			Result += `${"    ".repeat(indent + 1)}"${key}": ${line}${i < keys.length - 1 ? "," : ""}\n`;
		}

		Result += `${tab}}`;
		return Result;
	}
	
    const tab = "    ".repeat(indent);

    if (Array.isArray(data)) {
        if (data.length === 0) return "[]";

        const flatSimple = data.every(
            el => !Array.isArray(el) && !(el instanceof Object) || el.length === 0
        );

        if (flatSimple) {
            const inner = data.map(el => {
                if (Array.isArray(el)) {
                    return ArrayToString(el, indent + 1);
                } else if (el instanceof Object) {
                    return ObjectToString(el, indent + 1);
                } else {
                    return typeof el === "string" ? `"${el}"` : el;
                }
            }).join(", ");

            return `[${inner}]`;
        }

        let Result = "[\n";

        for (let i = 0; i < data.length; i++) {
            const value = data[i];
            const line = Array.isArray(value)
                ? ArrayToString(value, indent + 1)
                : value instanceof Object
                    ? ObjectToString(value, indent + 1)
                    : typeof value === "string"
                        ? `"${value}"`
                        : value;

            Result += `${"    ".repeat(indent + 1)}${line}${i < data.length - 1 ? "," : ""}\n`;
        }

        Result += `${tab}]`;
        return Result;
    } else if (data instanceof Object) {
        return ObjectToString(data, indent);
    } else {
        return typeof data === "string" ? `"${data}"` : data;
    }
}

/* --------------------------------------------------------------------------------- */

/* Анализированная информация */
let AnalyzedData = [];

/* Доп. информация */
let InfoData = {};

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
	
	function getTab(){ return "\t".repeat(InsideFunc); }
	let tab = getTab();
		
	if(Type==="NL"){
		ResultNASM += tab + "\n";
	}else if(Type==="A"){
		ResultNASM += tab + Obj[1] + "\n";
	}else if(Type==="C"){
		ResultNASM += tab + "; " + Obj[1] + "\n";
	}else if(Type==="TAG"){
		const Tag = Obj[1];
		if(Tag==="start"){
			ResultNASM += "__start__:\n";
			InsideFunc = 1;
		}else if(Tag==="end"){
			if(!IncludeTagEnd){
				ResultNASM += tab + "jmp __end__\n";
				InsideFunc = 0;
			}else{
				ResultNASM += "__end__:\n";
			}
			IncludeTagEnd = true;
		}
	}else if(Type==="cF"){
		let FuncArgs = InfoData["FunctionArguments"][Obj[1]];
		for(let i = 0; i < Obj[2].length; i++){
			let Arg = Obj[2][i];
			let ArgInfo = FuncArgs[i];
			if(ArgInfo !== Arg){
				ResultNASM += tab + "mov " + ArgInfo + ", " + Arg + "\n";
			}
		}
		ResultNASM += tab + "call " + Obj[1] + "\n";
	}else if(Type==="iF"){
		ResultNASM += Obj[1] + ":\n";
		InsideFunc = 1;
		for(let i = 0; i < Obj[3].length; i++){
			ConvertElement(Obj[3][i]);
		}
		ResultNASM += getTab() + "ret\n";
		InsideFunc = 0;
	}else if(Type==="I"){
		ResultNASM += "%include \"" + Obj[1] + "\"\n";
	}else if(Type==="M"){
		ResultNASM += tab + "mov " + Obj[1] + ", " + Obj[2] + "\n";
	}else if(Type==="P"){
		if(Obj[2]==="1"){
			ResultNASM += tab + "inc " + Obj[1] + "\n";
		}else{
			ResultNASM += tab + "add " + Obj[1] + ", " + Obj[2] + "\n";
		}
	} else{
		ResultNASM += tab + "; !!!WIP!!! Type [" + Type + "]\n";
	}
}

function Convert(){
	ResultNASM = "; Analyzed from Woowava-Analyze " + InfoData["AnalyzeVersion"] + " | Converted from Woowava-to-nasm " + VERSION + "\n";
	
	for(let i = 0; i < AnalyzedData.length; i++){
		ConvertElement(AnalyzedData[i]);
	}
	
	if(ResultNASM.endsWith("\n")){ ResultNASM = ResultNASM.slice(0,-1); }
	
	return ResultNASM;
}