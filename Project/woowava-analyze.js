/* Анализатор кода Woowava */

const VERSION = "0.0.0";

/* Проверка, полное ли кол-во аргументов */
if(process.argv.length != 4){ error("Пример использования: woowava-analyzer <input.wwv> <output.wwva>"); return; }

/* Входящий файл */
const InputFile  = process.argv[2];
/* Выходящий файл */
const OutputFile = process.argv[3];

console.log("Анализ Woowava начат!")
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
		
		/* Анализ кода */
		const Result = AnalyzeCode(code);
		
		console.log("Анализированная ифнормация =>");
		console.log(ArrayToString(AnalyzedData));
		
		console.log("Выходящий код =>");
		console.log(Line);
		console.log(Result);
		console.log(Line);
		
		fs.writeFile(OutputFile, Result, (error) => {
			if(error){ E("Произошла ошибка при записи файла [" + OutputFile + "]:", error.message); return; }
		});
	}catch(error){
		E("Произошла ошибка при анализе Woowava кода [" + InputFile + "]:", error.message);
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

    let result = "[\n";

    for (let i = 0; i < array.length; i++) {
        const value = array[i];
        const line = Array.isArray(value)
            ? ArrayToString(value, indent + 1)
            : typeof value === "string"
                ? `"${value}"`
                : value;

        result += `${"    ".repeat(indent + 1)}${line}${i < array.length - 1 ? "," : ""}\n`;
    }

    result += `${tab}]`;
    return result;
}

/* --------------------------------------------------------------------------------- */

/* Оригинальный код */
let OriginalCode = null;
/* Возвращаемый код */
let ResultCode   = null;

/* Анализированная информация */
let AnalyzedData = [];

/* Анализ кода Woowava [code] */
function AnalyzeCode(code){
	OriginalCode = code;
	ResultCode   = code;
	
	/* Удаление лишнего */
	ResultCode = ResultCode.replace(/\t/g, "");
	ResultCode = ResultCode.replace(/\n\r/g, "<space>");
	ResultCode = ResultCode.replace(/\n/g, "");
	ResultCode = ResultCode.replace(/\r/g, "");
	
	console.log("Однострочная версия =>");
	console.log(ResultCode);
	console.log(Line);
	
	/* Анализ сегментов кода */
	let HasCode = true;
	while(HasCode){
		ResultCode = ResultCode.trim();
		HasCode = AnalyzeSegment(true);
	}
	
	return AnalyzedDataToString();
}

/* Анализирует сегмент кода */
function AnalyzeSegment(mainSource){
	if(GET_Space    ()){ return true; }
	if(GET_Comment  ()){ return true; }
	if(GET_Assembler()){ return true; }
	if(mainSource){
		if(GET_Function()){ return true; }
	}
	if(GET_FunctionCall()){ return true; }
	
	return false;
}

/* Типы информации:
 * NL : Новая строка (пустая строка)
 * C  : Комментарий
 * A  : Вставка кода ассемблера
 * iF : Инициализация функции
 * cF : Вызов функции
 */

function GET_Space(){
	const Regex = /^<space>/;
	const Match = ResultCode.match(Regex);
	if(Match){
		AnalyzedData.push(["NL"]);
		
		ResultCode = ResultCode.replace(Regex, '');

		return true;
	}
	return false;
}

/* Получение: вставка кода ассемблера */
function GET_Assembler(){
	const Regex = /^\|([^|]*)\|/;
	const Match = ResultCode.match(Regex);
	if(Match){
		const Result = Match[0];
		AnalyzedData.push(["A",Result.slice(1,-1)]);

		ResultCode = ResultCode.replace(Regex, '');
		
		return true;
	}
	return false;
}

/* Получение: инициализация функции */
function GET_Function(){
	const Regex = /^function\s+([a-zA-Z_$][0-9a-zA-Z_$]*)\s*\(([^)]*)\)\s*\{([^}]*?)\}/;
	const Match = ResultCode.match(Regex);
	if(Match){
		const FunctionName	= Match[1];
		const FunctionArgs	= Match[2].split(',').map(arg => arg.trim()).filter(arg => arg);
		const FunctionContent = Match[3].trim();
		
		let OldCode = ResultCode;
		let OldAnalyze = AnalyzedData;

		ResultCode = FunctionContent;
		AnalyzedData = [];
		
		let HasCode = true;
		while(HasCode){
			ResultCode = ResultCode.trim();
			HasCode = AnalyzeSegment(false);
		}
		
		const FunctionContentAnalyze = AnalyzedData;
		
		AnalyzedData = OldAnalyze;
		ResultCode = OldCode;
		
		AnalyzedData.push(["iF",FunctionName,FunctionArgs,FunctionContentAnalyze]);

		ResultCode = ResultCode.replace(Regex, '');
		
		return true;
	}
	return false;
}

/* Получение: вызов функции */
function GET_FunctionCall() {
    const Regex = /^([a-zA-Z_$][0-9a-zA-Z_$]*)\s*\(([^)]*)\)\s*;/;
    const Match = ResultCode.match(Regex);
    if (Match) {
        const FunctionName = Match[1];
        const FunctionArgs = Match[2].split(',').map(arg => arg.trim()).filter(arg => arg);

        AnalyzedData.push(["cF", FunctionName, FunctionArgs]);

        ResultCode = ResultCode.replace(Regex, '');

        return true;
    }
    return false;
}

/* Получение: комментарий */
function GET_Comment() {
    // Регулярное выражение для многострочных комментариев
    const multiLineRegex = /^\/\*[\s\S]*?\*\//;

    const multiLineMatch = ResultCode.match(multiLineRegex);
    if (multiLineMatch) {
        const comment = multiLineMatch[0];
        AnalyzedData.push(["C", comment.slice(2,-2).trim()]);

        ResultCode = ResultCode.replace(multiLineRegex, '');
        return true;
    }

    return false;
}

/* --------------------------------------------------------------------------------- */

function AnalyzedObjectToString(Obj){
	const Type = Obj[0];
		
	var AddThis = "";
	
	if(Type==="A"){
		AddThis = "[" + Type + ",{{" + Obj[1] + "}}]";
	}else if(Type==="iF"){
		AddThis = "[" + Type + "," + Obj[1] + ",[" + "soon" + "],[" + "soon" + "]]";
	}else if(Type==="cF"){
		AddThis = "[" + Type + "," + Obj[1] + ",[" + "soon" + "]]";
	}else if(Type==="C"){
		AddThis = "[" + Type + ",{{" + Obj[1] + "}}]";
	}
	
	return AddThis + "\n";
}

function AnalyzedDataToString(){
	let Result = "# Woowava analyzed data | Created by Woowava-Analyze " + VERSION + "\n";
	for(let i = 0; i < AnalyzedData.length; i++){
		Result += AnalyzedObjectToString(AnalyzedData[i]);
	}
	return Result;
}