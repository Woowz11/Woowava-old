/* Анализатор кода Woowava */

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
		console.log(AnalyzedData);
		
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

/* --------------------------------------------------------------------------------- */

/* Оригинальный код */
var OriginalCode = null;
/* Возвращаемый код */
var ResultCode   = null;

/* Анализированная информация */
var AnalyzedData = [];

/* Анализ кода Woowava [code] */
function AnalyzeCode(code){
	OriginalCode = code;
	ResultCode   = code;
	
	/* Удаление лишнего */
	ResultCode = ResultCode.replace(/\n\r/g, "<space>");
	ResultCode = ResultCode.replace(/\n/g, "");
	ResultCode = ResultCode.replace(/\r/g, "");
	ResultCode = ResultCode.replace(/\t/g, "");
	
	/* Анализ сегментов кода */
	var HasCode = true;
	while(HasCode){
		console.log("while");
		ResultCode = ResultCode.trim();
		HasCode = AnalyzeSegment(true);
	}
	
	return ResultCode;
}

/* Анализирует сегмент кода */
function AnalyzeSegment(mainSource){
	if(GET_Assembler()){ console.log("Добавлен ассемблерный код"); return true; }
	if(mainSource){
		if(GET_Function()){ console.log("Добавлена функция"); return true; }
	}
	
	return false;
}

/* Типы информации:
 * A  : Вставка кода ассемблера
 * iF : Инициализация функции
 */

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
		const FunctionName    = Match[1];
		const FunctionArgs    = Match[2].split(',').map(arg => arg.trim()).filter(arg => arg);
		const FunctionContent = Match[3].trim();
		AnalyzedData.push(["iF",FunctionName,FunctionArgs,FunctionContent]);

		ResultCode = ResultCode.replace(Regex, '');
		
		return true;
	}
	return false;
}